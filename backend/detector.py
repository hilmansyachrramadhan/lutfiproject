"""Ensemble model ONNX: tiap frame diperiksa semua model, lalu kotak yang sama disatukan.

Inferensi murni onnxruntime + numpy/opencv (tanpa ultralytics/torch), agar image Docker lebih kecil
dan hemat RAM saat deploy. Pre/post-processing (letterbox, kandidat multi-label, NMS per kelas)
meniru perilaku default ultralytics YOLO untuk model .onnx yang sama, diverifikasi menghasilkan
deteksi yang identik (dibandingkan terhadap versi ultralytics pada frame video nyata)."""
import ast
import json
import threading
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image

from config import ALIAS, CONF_DEFAULT, IMG_SIZE, MERGE_IOU, MODELS

NMS_IOU = 0.7   # default ultralytics Model.predict() iou
MAX_DET = 50    # sama dengan max_det yang sebelumnya dipakai di Model.predict()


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


def _letterbox(img, new_shape, color=(114, 114, 114)):
    """Resize menjaga rasio lalu padding ke persegi new_shape x new_shape (perilaku default ultralytics
    untuk model dengan input shape tetap). Mengembalikan gambar, skala, dan padding kiri/atas."""
    h, w = img.shape[:2]
    r = min(new_shape / h, new_shape / w)
    nw, nh = int(round(w * r)), int(round(h * r))
    if (w, h) != (nw, nh):
        img = np.asarray(Image.fromarray(img).resize((nw, nh), Image.Resampling.BILINEAR))
    dw, dh = new_shape - nw, new_shape - nh
    left, top = dw // 2, dh // 2
    canvas = np.full((new_shape, new_shape, 3), color, dtype=np.uint8)
    canvas[top:top + nh, left:left + nw] = img
    return canvas, r, left, top


def _nms_xyxy(boxes: np.ndarray, scores: np.ndarray, iou_thr: float) -> list[int]:
    """Greedy NMS murni NumPy agar backend tidak bergantung pada OpenCV di lingkungan serverless."""
    order = scores.argsort()[::-1]
    x1, y1, x2, y2 = boxes[:, 0], boxes[:, 1], boxes[:, 2], boxes[:, 3]
    areas = np.maximum(0.0, x2 - x1) * np.maximum(0.0, y2 - y1)
    keep = []
    while order.size > 0:
        i = int(order[0])
        keep.append(i)
        if order.size == 1:
            break
        rest = order[1:]
        ix1 = np.maximum(x1[i], x1[rest])
        iy1 = np.maximum(y1[i], y1[rest])
        ix2 = np.minimum(x2[i], x2[rest])
        iy2 = np.minimum(y2[i], y2[rest])
        inter = np.maximum(0.0, ix2 - ix1) * np.maximum(0.0, iy2 - iy1)
        union = areas[i] + areas[rest] - inter
        iou_vals = np.where(union > 0, inter / union, 0.0)
        order = rest[iou_vals <= iou_thr]
    return keep


class OnnxModel:
    def __init__(self, path: str, conf_path: str):
        if not Path(path).exists():
            raise FileNotFoundError(f"Model tidak ditemukan: {path}")
        self.sess = ort.InferenceSession(path, providers=["CPUExecutionProvider"])
        self.inp_name = self.sess.get_inputs()[0].name
        self.out_name = self.sess.get_outputs()[0].name
        shape = self.sess.get_inputs()[0].shape
        self.imgsz = shape[2] if isinstance(shape[2], int) else IMG_SIZE   # ukuran input terkunci saat ekspor
        names_raw = ast.literal_eval(self.sess.get_modelmeta().custom_metadata_map["names"])
        self.names = {int(k): v for k, v in names_raw.items()}
        self.conf_cls = json.load(open(conf_path)) if Path(conf_path).exists() else {}
        self.infer(np.zeros((self.imgsz, self.imgsz, 3), np.uint8), 1.0)   # warm-up

    def thr(self, name: str, boost: float) -> float:
        return self.conf_cls.get(name, CONF_DEFAULT) * boost

    def infer(self, frame, boost):
        h0, w0 = frame.shape[:2]
        img, r, pad_x, pad_y = _letterbox(frame, self.imgsz)
        rgb = img[:, :, ::-1].astype(np.float32) / 255.0
        x = rgb.transpose(2, 0, 1)[None]
        pred = self.sess.run([self.out_name], {self.inp_name: np.ascontiguousarray(x)})[0][0].T  # (anchors, 4+nc)
        boxes_xywh_all, scores_all = pred[:, :4], pred[:, 4:]

        # Kandidat multi-label: tiap pasangan (anchor, kelas) yang lolos ambang terendah jadi kandidat
        # sendiri-sendiri (bukan cuma kelas dengan skor tertinggi per anchor) -- meniru perilaku default
        # ultralytics non_max_suppression() untuk model multi-kelas.
        floor = max(0.05, min(self.thr(n, boost) for n in self.names.values()))
        anchor_i, cls_ids = np.nonzero(scores_all >= floor)
        if len(anchor_i) == 0:
            return []
        confs = scores_all[anchor_i, cls_ids]
        boxes_xywh = boxes_xywh_all[anchor_i]
        names_arr = np.array([self.names[c] for c in cls_ids])
        thrs = np.array([self.thr(n, boost) for n in names_arr])
        keep = confs >= thrs
        boxes_xywh, cls_ids, confs, names_arr = boxes_xywh[keep], cls_ids[keep], confs[keep], names_arr[keep]
        if len(confs) == 0:
            return []

        cx, cy, bw, bh = boxes_xywh[:, 0], boxes_xywh[:, 1], boxes_xywh[:, 2], boxes_xywh[:, 3]
        boxes_xyxy = np.stack([cx - bw / 2, cy - bh / 2, cx + bw / 2, cy + bh / 2], axis=1)

        out = []
        for c in np.unique(cls_ids):
            m = cls_ids == c
            b, s = boxes_xyxy[m], confs[m]
            idxs = _nms_xyxy(b, s, NMS_IOU)
            for i in idxs:
                bx = b[i]
                ox1 = max(0.0, min((bx[0] - pad_x) / r, w0))
                oy1 = max(0.0, min((bx[1] - pad_y) / r, h0))
                ox2 = max(0.0, min((bx[2] - pad_x) / r, w0))
                oy2 = max(0.0, min((bx[3] - pad_y) / r, h0))
                name = self.names[c]
                out.append({"name": ALIAS.get(name, name), "conf": float(s[i]), "box": (ox1, oy1, ox2, oy2)})
        out.sort(key=lambda d: -d["conf"])
        return out[:MAX_DET]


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
