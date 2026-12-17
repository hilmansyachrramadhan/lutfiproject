"""Konteks lingkungan (indoor/outdoor + cuaca) dari model MobileNetV3-Small multi-task milik Luthfi (smart_glasses.onnx).

Aturan sama dengan demo_webcam.py: gambar di-resize 224x224, normalisasi ImageNet, softmax pada dua keluaran,
bila indoor berhenti, bila outdoor pilih cuaca terbaik dengan MENGABAIKAN kelas `none`, lalu filter stabilitas
(5 prediksi sama berturut-turut dengan confidence >= 0,80) dan jeda antarucapan.

Beda dengan demo desktop: di web hasil dikirim ke browser, dan pengumuman hanya diucapkan saat konteks BERUBAH
(CONTEXT_REPEAT_SEC > 0 untuk mengulang tiap sekian detik).
Bila smart_glasses.onnx tidak ada, modul ini mati diam-diam dan sisa aplikasi tetap jalan.
"""
from __future__ import annotations

import os
from collections import deque
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image

BASE = Path(__file__).parent
CONTEXT_MODEL = os.getenv("CONTEXT_MODEL", str(BASE / "smart_glasses.onnx"))
INPUT_SIZE = 224
MEAN = np.array([0.485, 0.456, 0.406], np.float32).reshape(1, 1, 3)
STD = np.array([0.229, 0.224, 0.225], np.float32).reshape(1, 1, 3)

IO_CLASSES = ["indoor", "outdoor"]                                    # indoor=0, outdoor=1
WEATHER_CLASSES = ["none", "cerah", "berawan", "hujan", "minim_cahaya"]  # none=0 ... minim_cahaya=4

CONF_MIN = float(os.getenv("CONTEXT_CONF", "0.80"))               # confidence minimum
STABLE_N = int(os.getenv("CONTEXT_STABLE", "5"))                  # prediksi sama berturut-turut
MIN_GAP = float(os.getenv("CONTEXT_MIN_GAP", "10"))               # jeda minimum antarucapan konteks (detik)
REPEAT_SEC = float(os.getenv("CONTEXT_REPEAT_SEC", "0"))          # 0 = tidak mengulang bila konteks sama

TEKS = {
    ("indoor", None): "Anda berada di dalam ruangan",
    ("outdoor", "cerah"): "Di luar ruangan, cuaca cerah",
    ("outdoor", "berawan"): "Di luar ruangan, cuaca berawan",
    ("outdoor", "hujan"): "Di luar ruangan, sedang hujan",
    ("outdoor", "minim_cahaya"): "Di luar ruangan, pencahayaan minim",
}


def _softmax(x: np.ndarray) -> np.ndarray:
    e = np.exp(x - x.max())
    return e / e.sum()


class ContextModel:
    """Satu sesi ONNX Runtime yang dipakai bersama semua koneksi (model kecil, 4,4 MB)."""

    def __init__(self, path: str):
        so = ort.SessionOptions()
        so.intra_op_num_threads = 1          # kecil: satu thread cukup, sisakan CPU untuk YOLO
        self.s = ort.InferenceSession(path, so, providers=["CPUExecutionProvider"])
        self.inp = self.s.get_inputs()[0].name
        self.out = [o.name for o in self.s.get_outputs()]   # io_logits, weather_logits
        self.predict(np.zeros((224, 224, 3), np.uint8))       # warm-up

    def predict(self, frame_bgr: np.ndarray):
        rgb = np.asarray(
            Image.fromarray(frame_bgr[:, :, ::-1]).resize((INPUT_SIZE, INPUT_SIZE), Image.Resampling.BILINEAR)
        )
        x = ((rgb.astype(np.float32) / 255.0 - MEAN) / STD).transpose(2, 0, 1)[None]
        io_l, w_l = self.s.run(self.out, {self.inp: np.ascontiguousarray(x)})
        io_p, w_p = _softmax(io_l[0]), _softmax(w_l[0])
        io_i = int(io_p.argmax())
        if io_i == 0:
            return "indoor", None, float(io_p[0])
        w_i = 1 + int(w_p[1:].argmax())            # abaikan kelas none (indeks 0)
        w_conf = float(w_p[w_i] / w_p[1:].sum())   # normalisasi tanpa none
        return "outdoor", WEATHER_CLASSES[w_i], min(float(io_p[1]), w_conf)


_model: ContextModel | None = None
_loaded = False


def load() -> ContextModel | None:
    global _model, _loaded
    if not _loaded:
        _loaded = True
        if Path(CONTEXT_MODEL).exists():
            _model = ContextModel(CONTEXT_MODEL)
            print("Model konteks dipakai:", CONTEXT_MODEL)
        else:
            print(f"[info] model konteks dilewati (berkas tidak ada): {CONTEXT_MODEL}")
    return _model


def available() -> bool:
    return load() is not None


class ContextTracker:
    """Filter stabilitas + keputusan suara untuk satu koneksi."""

    def __init__(self):
        self.hist: deque = deque(maxlen=STABLE_N)
        self.stable: tuple | None = None       # (io, weather) yang sudah stabil
        self.last_said: tuple | None = None
        self.last_say_t = -1e9
        self.last_same_t = -1e9

    def update(self, frame, now: float) -> dict:
        m = load()
        if m is None:
            return {"context": None, "context_speech": None}
        io, weather, conf = m.predict(frame)
        self.hist.append((io, weather) if conf >= CONF_MIN else None)
        if len(self.hist) == STABLE_N and self.hist[0] is not None and all(h == self.hist[0] for h in self.hist):
            self.stable = self.hist[0]

        speech = None
        if self.stable is not None:
            changed = self.stable != self.last_said
            repeat = REPEAT_SEC > 0 and now - self.last_same_t >= REPEAT_SEC
            if (changed and now - self.last_say_t >= MIN_GAP) or (not changed and repeat):
                speech = {"text": TEKS[self.stable]}
                self.last_said, self.last_say_t, self.last_same_t = self.stable, now, now

        shown = self.stable
        return {
            "context": {
                "io": shown[0] if shown else None,
                "weather": shown[1] if shown else None,
                "text": TEKS[shown] if shown else None,
                "now": {"io": io, "weather": weather, "conf": round(conf, 3)},   # prediksi mentah frame ini
            },
            "context_speech": speech,
        }
