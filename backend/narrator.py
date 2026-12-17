"""Logika pengumuman suara. Dipindahkan dari sel video di notebook (pilih objek, susun kalimat, perpendek, jeda).

Beda dengan notebook: suaranya tidak dibuat di server (espeak-ng -> wav). Server hanya memutuskan APA dan KAPAN
diucapkan; browser yang mengucapkannya (Web Speech API), sehingga terdengar di perangkat pengunjung.
Satu `Session` dibuat per koneksi WebSocket, jadi banyak pengunjung tidak saling mengganggu.
"""
from __future__ import annotations

import math
from collections import deque
from statistics import median

from config import (CALIB_WIDTH, CAM_HEIGHT, CAM_PITCH, CHARS_PER_SEC, DANGER_M, FOCAL_PX, GROUND, HFOV_DEG, KNOWN_H,
                    MAX_ITEMS, MAX_RATE_MULT, MAX_SAY, MAX_SPEECH, MIN_BOX_FRAC, NAMA, NODIST_RANK, PRIORITY, REPEAT_SEC, SMOOTH_SPAN,
                    URGENT_GAP, WARN_M)
from context import ContextTracker
from distance_est import Camera, DistanceEstimator

RANK = {"clear": 0, "info": 1, "warning": 2, "danger": 3}


def arah(cx, W):
    return "kiri" if cx < 0.4 * W else "kanan" if cx > 0.6 * W else "depan"


def kalimat(item, meter=True):
    """item = (nama, arah, jarak): jarak berupa angka (m), 'dekat', atau None (tanpa jarak)."""
    nm, ar, dm = item
    if dm is None:
        return f"{nm} {ar}"
    if dm == "dekat":
        return f"{nm} {ar} dekat"
    j = str(round(dm * 2) / 2).replace(".", ",")
    return f"{nm} {ar} {j} meter" if meter else f"{nm} {ar} {j}"


def varian_ucapan(items):
    """Daftar (kalimat, jumlah objek) dari yang terlengkap ke yang terringkas: kurangi 'meter', lalu kurangi jumlah objek."""
    out = []
    for k in range(len(items), 0, -1):
        s = items[:k]
        out.append((", ".join(kalimat(i) for i in s), k))
        out.append((" ".join(kalimat(i, False) for i in s), k))
    return out


def durasi(teks, rate):
    """Perkiraan durasi ucapan (detik). Notebook mengukur wav espeak; di web browser yang bicara, jadi diperkirakan."""
    return len(teks) / (CHARS_PER_SEC * rate)


def muat_ucapan(varian, base_rate):
    """Seperti sintesis_cepat di notebook: percepat kalimat sampai <= MAX_SPEECH, kalau tetap panjang pakai varian lebih ringkas."""
    max_rate = min(1.3, base_rate * MAX_RATE_MULT)
    best = None
    for teks, k in varian:
        rate = base_rate
        for _ in range(3):
            if durasi(teks, rate) <= MAX_SPEECH or rate >= max_rate:
                break
            rate = min(max_rate, rate * durasi(teks, rate) / MAX_SPEECH * 1.05)
        dur = durasi(teks, rate)
        if dur <= MAX_SPEECH:
            return teks, k, rate, dur
        if best is None or dur < best[3]:
            best = (teks, k, rate, dur)
    return best


def _urut(c):
    return -PRIORITY.get(c["name"], 1.0) / max(c["dm"] if c["dm"] is not None else NODIST_RANK, 0.7)


def pilih(cand, t, said):
    """Pilih objek yang boleh diumumkan sekarang, urut prioritas / jarak; tidak mengulang kelas + arah yang sama."""
    ready = []
    for c in cand:
        dm = c["dm"]
        if dm is not None and dm > MAX_SAY:
            continue
        if dm is None and not c["big"]:
            continue
        t0, d0 = said.get(c["tid"], (-99.0, None))
        moved = dm is not None and d0 is not None and abs(dm - d0) > 1.0
        if t - t0 > REPEAT_SEC or moved:
            ready.append(c)
    ready.sort(key=_urut)
    out, seen = [], set()
    for c in ready:
        key = (c["name"], c["ar"])
        if key in seen:
            continue
        seen.add(key)
        out.append(c)
    return out[:MAX_ITEMS]


def level_of(name, dm, near):
    """Tingkat bahaya untuk warna layar, getar, dan bip (bukan bagian logika suara notebook)."""
    p = PRIORITY.get(name, 1.0)
    if near:
        return "danger"
    if dm is None:
        return "info"
    if dm < DANGER_M or (p >= 2.5 and dm < DANGER_M * 2):
        return "danger"
    if dm < WARN_M or (p >= 2.0 and dm < WARN_M * 1.5):
        return "warning"
    return "info"


def _iou(a, b):
    ix = max(0.0, min(a[2], b[2]) - max(a[0], b[0]))
    iy = max(0.0, min(a[3], b[3]) - max(a[1], b[1]))
    inter = ix * iy
    union = (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter
    return inter / union if union > 0 else 0.0


class IouTracker:
    """Pelacak sederhana (kelas sama + IoU) per sesi. Dipakai sebagai pengganti model.track() milik ultralytics,
    karena state tracker di model dipakai bersama semua koneksi dan akan tercampur bila ada banyak pengunjung."""

    def __init__(self, iou_thr=0.25, max_age=1.0):
        self.tracks, self.next, self.iou_thr, self.max_age = {}, 1, iou_thr, max_age

    def update(self, dets, now):
        ids, used, pairs = [None] * len(dets), set(), []
        for i, (name, box) in enumerate(dets):
            for tid, (tname, tbox, _) in self.tracks.items():
                if tname == name:
                    v = _iou(box, tbox)
                    if v >= self.iou_thr:
                        pairs.append((v, i, tid))
        for _, i, tid in sorted(pairs, reverse=True):
            if ids[i] is None and tid not in used:
                ids[i] = tid
                used.add(tid)
        for i, (name, box) in enumerate(dets):
            if ids[i] is None:
                ids[i], self.next = self.next, self.next + 1
            self.tracks[ids[i]] = (name, box, now)
        self.tracks = {k: v for k, v in self.tracks.items() if now - v[2] <= self.max_age}
        return ids


class TimeSmoother:
    """Median jarak per objek dari pembacaan SEKian detik terakhir. TrackSmoother notebook memakai 5 frame (0,17 detik pada
    30 fps), tetapi di web hanya 2-5 frame per detik sehingga 5 frame bisa berarti 1-2 detik tertinggal."""

    def __init__(self, span=SMOOTH_SPAN, max_n=5):
        self.span, self.max_n, self._h = span, max_n, {}

    def update(self, tid, value, now):
        h = self._h.setdefault(tid, deque())
        h.append((now, value))
        while len(h) > self.max_n or now - h[0][0] > self.span:
            h.popleft()
        return median(v for _, v in h)

    def prune(self, now):
        self._h = {k: h for k, h in self._h.items() if h and now - h[-1][0] < 2.0}


class Session:
    def __init__(self):
        self.tracker, self.smooth = IouTracker(), TimeSmoother()
        self.ctx = ContextTracker()                           # indoor/outdoor + cuaca (model smart_glasses.onnx)
        self.last_say = -99.0
        self.said, self.busy_until, self.banner = {}, 0.0, ("", 0.0)
        self.rate, self.boost = 1.0, 1.0
        self._est, self._est_key, self._n = None, None, 0

    def _estimator(self, W, H):
        if self._est_key != (W, H):
            f = FOCAL_PX * W / CALIB_WIDTH if FOCAL_PX else None
            cam = Camera(W, H, hfov_deg=HFOV_DEG, focal_px=f, cam_height_m=CAM_HEIGHT, pitch_deg=CAM_PITCH)
            self._est, self._est_key = DistanceEstimator(cam, KNOWN_H, GROUND), (W, H)
        return self._est

    def process(self, dets, W, H, now):
        """dets = [{'name','conf','box':(x1,y1,x2,y2) piksel}]. Mengembalikan dict hasil untuk frontend."""
        est = self._estimator(W, H)
        ids = self.tracker.update([(d["name"], d["box"]) for d in dets], now)
        cand = []
        for d, tid in zip(dets, ids):
            name, box = d["name"], d["box"]
            x1, y1, x2, y2 = box
            cx = (x1 + x2) / 2
            near = name in GROUND and y2 >= H - 3                 # dasar objek terpotong tepi bawah = sangat dekat
            dist = None if near else est.estimate(name, box)
            dm = 1.0 if near else (self.smooth.update(tid, dist.range, now) if dist is not None else None)
            cand.append(dict(name=name, tid=tid, cx=cx, ar=arah(cx, W), dm=dm, near=near, conf=d["conf"], box=box,
                             big=(y2 - y1) >= MIN_BOX_FRAC * H, level=level_of(name, dm, near)))

        speech = None
        if cand:
            items = pilih(cand, now, self.said)
            urgent = [c for c in items if c["level"] == "danger"]
            if now >= self.busy_until:                            # kalimat sebelumnya sudah selesai
                chosen = items
            elif urgent and now - self.last_say >= URGENT_GAP:    # bahaya boleh memotong kalimat yang masih panjang
                chosen = urgent
            else:
                chosen = []
            items = chosen
            if items:
                var = varian_ucapan([(NAMA.get(c["name"], c["name"]), c["ar"], "dekat" if c["near"] else c["dm"]) for c in items])
                teks, k, rate, dur = muat_ucapan(var, self.rate)
                spoken = items[:k]
                for c in spoken:
                    self.said[c["tid"]] = (now, c["dm"])
                self.busy_until = now + dur + 0.3
                self.last_say = now
                self.banner = (teks, now + max(dur, 1.5))
                speech = {"text": teks, "rate": round(rate, 2), "zone": spoken[0]["ar"],
                          "level": max((c["level"] for c in spoken), key=RANK.get)}

        self._n += 1
        if self._n % 200 == 0:                                    # bersihkan memori sesi panjang
            self.said = {k: v for k, v in self.said.items() if now - v[0] < 60}
            self.smooth.prune(now)

        return {
            "type": "result",
            "level": max((c["level"] for c in cand), key=RANK.get, default="clear"),
            "message": self._message(cand, now),
            "speech": speech,
            "zones": self._zones(cand),
            "detections": [self._out(c, W, H) for c in cand],
        }

    def _message(self, cand, now):
        if now < self.banner[1]:
            text = self.banner[0]
        else:
            show = [c for c in cand if (c["dm"] is not None and c["dm"] <= MAX_SAY) or (c["dm"] is None and c["big"])]
            if not cand:
                return "Tidak ada objek terdeteksi."
            if not show:
                return "Tidak ada objek dekat."
            show.sort(key=_urut)
            seen, parts = set(), []
            for c in show:
                if (c["name"], c["ar"]) in seen:
                    continue
                seen.add((c["name"], c["ar"]))
                parts.append(kalimat((NAMA.get(c["name"], c["name"]), c["ar"], "dekat" if c["near"] else c["dm"])))
                if len(parts) == 2:
                    break
            text = ", ".join(parts)
        return text[0].upper() + text[1:]

    @staticmethod
    def _zones(cand):
        zones = {}
        for z in ("kiri", "depan", "kanan"):
            inside = [c for c in cand if c["ar"] == z]
            dist = [c["dm"] for c in inside if c["dm"] is not None]
            zones[z] = {"level": max((c["level"] for c in inside), key=RANK.get, default="clear"),
                        "distance": min(dist) if dist else None, "count": len(inside)}
        return zones

    @staticmethod
    def _out(c, W, H):
        x1, y1, x2, y2 = c["box"]
        return {"label": NAMA.get(c["name"], c["name"]), "name": c["name"], "conf": round(c["conf"], 2),
                "box": [round(x1 / W, 4), round(y1 / H, 4), round(x2 / W, 4), round(y2 / H, 4)],
                "zone": c["ar"], "distance": None if c["dm"] is None else round(c["dm"], 1),
                "near": c["near"], "level": c["level"]}
