"""Pandu - backend FastAPI untuk kacamata navigasi asistif.

Jalankan:  uvicorn main:app --host 0.0.0.0 --port 8000
"""
import asyncio
import base64
import io
import json
import sys
import threading
import time
from contextlib import asynccontextmanager
from pathlib import Path

import numpy as np
from fastapi import FastAPI, Header, HTTPException, Query, Request, Response, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from PIL import Image

_HERE = Path(__file__).resolve().parent
if str(_HERE) not in sys.path:
    sys.path.insert(0, str(_HERE))

from config import DEVICE, MODELS, NAMA
from detector import Detector
import context
import tts
from narrator import Session

detector: Detector | None = None
_detector_lock = threading.Lock()
_sessions: dict[str, tuple[float, Session]] = {}
_sessions_lock = threading.Lock()
_SESSION_TTL = 120.0
_MAX_SESSIONS = 64


def get_detector() -> Detector:
    """Inisialisasi model secara malas agar tetap aman bila ASGI lifespan tidak dipanggil."""
    global detector
    if detector is not None:
        return detector
    with _detector_lock:
        if detector is None:
            det = Detector()
            context.load()
            print("Kelas di model:", dict(det.names))
            print("Kelas tanpa nama Indonesia (diucapkan dengan nama aslinya):",
                  [n for n in det.names.values() if n not in NAMA])
            detector = det
    return detector


@asynccontextmanager
async def lifespan(_: FastAPI):
    get_detector()
    yield


app = FastAPI(title="Pandu API", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


@app.get("/")
def root():
    return {"status": "ok", "service": "pandu-api", "runtime": "onnxruntime-cpu"}


@app.get("/health")
@app.get("/api/health")
def health():
    det = get_detector()
    names = dict(det.names)
    return {"ok": True, "model": [p for p, _ in MODELS], "device": DEVICE or "auto",
            "imgsz": det.imgsz,
            "per_class_conf": bool(det.conf_cls), "classes": names,
            "tanpa_nama_indonesia": [n for n in names.values() if n not in NAMA],
            "tts_server": tts.available(), "context_model": context.available()}


@app.get("/api/tts")
def api_tts(text: str, rate: float = 1.0):
    """Ucapan bahasa Indonesia (wav) dari espeak-ng, untuk perangkat tanpa suara Indonesia."""
    if not tts.available():
        raise HTTPException(503, "espeak-ng belum terpasang di server")
    try:
        wav = tts.synth(text, min(max(rate, 0.6), 2.5))
    except Exception:
        raise HTTPException(500, "gagal membuat suara")
    return Response(wav, media_type="audio/wav", headers={"Cache-Control": "public, max-age=86400"})


def _clamp_config(session: Session, boost: float | None = None, rate: float | None = None):
    if boost is not None:
        session.boost = min(max(float(boost), 0.5), 1.6)
    if rate is not None:
        session.rate = min(max(float(rate), 0.6), 1.6)


def apply_config(raw: str, session: Session):
    """Pesan dari klien: {"type":"config","boost":1.0,"rate":1.0}."""
    try:
        data = json.loads(raw)
        if data.get("type") != "config":
            return
        _clamp_config(session, data.get("boost"), data.get("rate"))
    except (ValueError, TypeError):
        pass


def decode_image(raw: bytes) -> np.ndarray | None:
    """Decode JPEG/PNG mentah menjadi array BGR uint8 tanpa bergantung pada OpenCV."""
    if not raw:
        return None
    try:
        with Image.open(io.BytesIO(raw)) as img:
            rgb = np.asarray(img.convert("RGB"))
            return np.ascontiguousarray(rgb[:, :, ::-1])
    except Exception:
        return None


def encode_preview(frame, width: int = 480) -> str:
    h, w = frame.shape[:2]
    small = Image.fromarray(frame[:, :, ::-1]).resize((width, int(h * width / w)), Image.Resampling.BILINEAR)
    buf = io.BytesIO()
    small.save(buf, format="JPEG", quality=60)
    return base64.b64encode(buf.getvalue()).decode()


def _get_http_session(session_id: str | None) -> Session:
    if not session_id:
        return Session()
    now = time.monotonic()
    with _sessions_lock:
        expired = [k for k, (ts, _) in _sessions.items() if now - ts > _SESSION_TTL]
        for k in expired:
            del _sessions[k]
        entry = _sessions.get(session_id)
        if entry is not None:
            _sessions[session_id] = (now, entry[1])
            return entry[1]
        if len(_sessions) >= _MAX_SESSIONS:
            oldest = min(_sessions.items(), key=lambda item: item[1][0])[0]
            del _sessions[oldest]
        sess = Session()
        _sessions[session_id] = (now, sess)
        return sess


def analyse(frame, session: Session) -> dict:
    """Deteksi + jarak + keputusan suara untuk satu frame (jalan di thread terpisah)."""
    t0 = time.perf_counter()
    det = get_detector()
    h, w = frame.shape[:2]
    now = time.monotonic()
    result = session.process(det.infer(frame, session.boost), w, h, now)
    result.update(session.ctx.update(frame, now))      # konteks indoor/outdoor + cuaca
    result["latency_ms"] = round((time.perf_counter() - t0) * 1000)
    return result


# ---------- Mode HTTP stateless (untuk Vercel Serverless & proxy same-origin /api/*) ----------
@app.post("/api/detect")
async def api_detect(
    request: Request,
    boost: float = Query(default=1.0),
    rate: float = Query(default=1.0),
    x_session_id: str | None = Header(default=None),
):
    raw = await request.body()
    frame = decode_image(raw)
    if frame is None:
        raise HTTPException(400, "Gambar tidak valid atau kosong")
    session = _get_http_session(x_session_id)
    _clamp_config(session, boost, rate)
    loop = asyncio.get_running_loop()
    return await loop.run_in_executor(None, analyse, frame, session)


# ---------- Mode 1: browser mengirim frame JPEG (kamera HP / laptop / video contoh) ----------
@app.websocket("/ws/detect")
async def ws_detect(ws: WebSocket):
    await ws.accept()
    await ws.send_json({"type": "ready"})
    session = Session()
    loop = asyncio.get_running_loop()
    try:
        while True:
            msg = await ws.receive()
            if msg["type"] == "websocket.disconnect":
                break
            if msg.get("text"):
                apply_config(msg["text"], session)
                continue
            frame = decode_image(msg.get("bytes") or b"")
            if frame is None:
                await ws.send_json({"type": "skip"})
                continue
            await ws.send_json(await loop.run_in_executor(None, analyse, frame, session))
    except WebSocketDisconnect:
        pass


# ---------- Mode 2: server menarik stream dari kacamata (ESP32-CAM MJPEG/RTSP) ----------
class StreamReader(threading.Thread):
    def __init__(self, url: str):
        super().__init__(daemon=True)
        self.url, self.running, self.error = url, True, None
        self._frame, self._lock = None, threading.Lock()

    def run(self):
        try:
            import cv2
        except ImportError:
            self.error = "stream-open"
            return
        cap = cv2.VideoCapture(self.url)
        if not cap.isOpened():
            self.error = "stream-open"
            return
        misses = 0
        while self.running:
            ok, frame = cap.read()
            if not ok:
                misses += 1
                if misses > 50:
                    self.error = "stream-lost"
                    break
                time.sleep(0.05)
                continue
            misses = 0
            with self._lock:
                self._frame = frame
        cap.release()

    def take(self):
        with self._lock:
            frame, self._frame = self._frame, None
        return frame


@app.websocket("/ws/stream")
async def ws_stream(ws: WebSocket, url: str):
    await ws.accept()
    await ws.send_json({"type": "ready"})
    session = Session()
    loop = asyncio.get_running_loop()
    reader = StreamReader(url)
    reader.start()

    async def listen():
        try:
            while True:
                apply_config(await ws.receive_text(), session)
        except (WebSocketDisconnect, RuntimeError):
            pass

    listener = asyncio.create_task(listen())
    try:
        while not listener.done():
            if reader.error:
                await ws.send_json({"type": "error", "code": reader.error})
                break
            frame = reader.take()
            if frame is None:
                await asyncio.sleep(0.03)
                continue
            result = await loop.run_in_executor(None, analyse, frame, session)
            result["frame"] = encode_preview(frame)
            await ws.send_json(result)
    except (WebSocketDisconnect, RuntimeError):
        pass
    finally:
        reader.running = False
        listener.cancel()


# ---------- Sajikan frontend hasil build (satu server untuk semuanya) ----------
# Harus paling akhir agar tidak menimpa route /api dan /ws.
_here = Path(__file__).parent
WEB_DIR = next((d for d in (_here / "static", _here.parent / "frontend" / "dist") if d.is_dir()), None)
if WEB_DIR:
    app.mount("/", StaticFiles(directory=WEB_DIR, html=True), name="web")
