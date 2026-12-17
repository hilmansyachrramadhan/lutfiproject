"""Pandu - backend FastAPI untuk kacamata navigasi asistif.

Jalankan:  uvicorn main:app --host 0.0.0.0 --port 8000
"""
import asyncio
import base64
import json
import threading
import time
from contextlib import asynccontextmanager
from pathlib import Path

import cv2
import numpy as np
from fastapi import FastAPI, HTTPException, Response, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from config import DEVICE, MODELS, NAMA
from detector import Detector
import context
import tts
from narrator import Session

detector: Detector | None = None


@asynccontextmanager
async def lifespan(_: FastAPI):
    global detector
    detector = Detector()
    context.load()
    print("Kelas di model:", dict(detector.names))
    print("Kelas tanpa nama Indonesia (diucapkan dengan nama aslinya):", [n for n in detector.names.values() if n not in NAMA])
    yield


app = FastAPI(title="Pandu API", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


@app.get("/api/health")
def health():
    names = dict(detector.names) if detector else {}
    return {"ok": detector is not None, "model": [p for p, _ in MODELS], "device": DEVICE or "auto",
            "imgsz": detector.imgsz if detector else None,
            "per_class_conf": bool(detector and detector.conf_cls), "classes": names,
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


def apply_config(raw: str, session: Session):
    """Pesan dari klien: {"type":"config","boost":1.0,"rate":1.0}."""
    try:
        data = json.loads(raw)
        if data.get("type") != "config":
            return
        if "boost" in data:
            session.boost = min(max(float(data["boost"]), 0.5), 1.6)
        if "rate" in data:
            session.rate = min(max(float(data["rate"]), 0.6), 1.6)
    except (ValueError, TypeError):
        pass


def encode_preview(frame, width: int = 480) -> str:
    h, w = frame.shape[:2]
    small = cv2.resize(frame, (width, int(h * width / w)))
    _, buf = cv2.imencode(".jpg", small, [cv2.IMWRITE_JPEG_QUALITY, 60])
    return base64.b64encode(buf).decode()


def analyse(frame, session: Session) -> dict:
    """Deteksi + jarak + keputusan suara untuk satu frame (jalan di thread terpisah)."""
    t0 = time.perf_counter()
    h, w = frame.shape[:2]
    now = time.monotonic()
    result = session.process(detector.infer(frame, session.boost), w, h, now)
    result.update(session.ctx.update(frame, now))      # konteks indoor/outdoor + cuaca
    result["latency_ms"] = round((time.perf_counter() - t0) * 1000)
    return result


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
            frame = cv2.imdecode(np.frombuffer(msg.get("bytes") or b"", np.uint8), cv2.IMREAD_COLOR)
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
