"""Ensemble model ONNX: tiap frame diperiksa semua model, lalu kotak yang sama disatukan."""
import ast
import json
import threading
from pathlib import Path

import numpy as np
import onnxruntime as ort
from ultralytics import YOLO

from config import ALIAS, CONF_DEFAULT, DEVICE, IMG_SIZE, MERGE_IOU, MODELS


def iou(a, b):
    ix = max(0.0, min(a[2], b[2]) - max(a[0], b[0]))
    iy = max(0.0, min(a[3], b[3]) - max(a[1], b[1]))
    inter = ix * iy
    return inter / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter + 1e-9)


def merge(dets):
    """Kotak sekelas yang menumpuk digabung: posisi dirata-rata menurut confidence, confidence diambil yang tertinggi.
    Kotak yang hanya ditemukan satu model tetap dipakai, agar lebih sedikit bahaya terlewat."""
    groups = []
    for d in sorted(dets, key=lambda d: -d["conf"]):
        g = next((g for g in groups if g[0]["name"] == d["name"] and iou(g[0]["box"], d["box"]) >= MERGE_IOU), None)
        if g:
            g.append(d)
        else:
            groups.append([d])
    return [{"name": g[0]["name"], "conf": g[0]["conf"],
             "box": tuple(np.average([d["box"] for d in g], axis=0, weights=[d["conf"] for d in g]).tolist())}
            for g in groups]


class OnnxModel:
    def __init__(self, path: str, conf_path: str):
        if not Path(path).exists():
            raise FileNotFoundError(f"Model tidak ditemukan: {path}")
        shape = ort.InferenceSession(path, providers=["CPUExecutionProvider"]).get_inputs()[0].shape
        self.imgsz = shape[2] if isinstance(shape[2], int) else IMG_SIZE   # ukuran input terkunci saat ekspor
        self.model = YOLO(path, task="detect")
        self.conf_cls = json.load(open(conf_path)) if Path(conf_path).exists() else {}
        res = self.predict(np.zeros((self.imgsz, self.imgsz, 3), np.uint8), 0.5)   # warm-up
        self.names = res.names

    def predict(self, frame, conf):
        return self.model.predict(frame, conf=conf, imgsz=self.imgsz, max_det=50, verbose=False, device=DEVICE)[0]

    def thr(self, name: str, boost: float) -> float:
        return self.conf_cls.get(name, CONF_DEFAULT) * boost

    def infer(self, frame, boost):
        floor = max(0.05, min(self.thr(n, boost) for n in self.names.values()))
        out = []
        for b in self.predict(frame, floor).boxes:
            name = str(self.names[int(b.cls[0])])
            conf = float(b.conf[0])
            if conf >= self.thr(name, boost):
                out.append({"name": ALIAS.get(name, name), "conf": conf, "box": tuple(b.xyxy[0].tolist())})
        return out


class Detector:
    def __init__(self):
        self.models = []
        for p, c in MODELS:
            if Path(p).exists():
                self.models.append(OnnxModel(p, c))
            else:
                print(f"[info] model dilewati (berkas tidak ada): {p}")
        if not self.models:
            raise FileNotFoundError("Tidak ada model ONNX. Taruh best.onnx di folder backend/ (atau atur MODEL_PATH).")
        print("Model dipakai:", [p for p, _ in MODELS if Path(p).exists()])
        names = dict.fromkeys(ALIAS.get(n, n) for m in self.models for n in m.names.values())
        self.names = dict(enumerate(names))
        self.imgsz = max(m.imgsz for m in self.models)
        self.conf_cls = self.models[0].conf_cls
        self.lock = threading.Lock()

    def infer(self, frame, boost: float = 1.0):
        with self.lock:
            return merge([d for m in self.models for d in m.infer(frame, boost)])
