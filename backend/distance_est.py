"""Estimasi jarak monokular (satu kamera) untuk hasil deteksi YOLO. Hanya memakai library standar Python.

Model kamera lubang jarum (pinhole). Koordinat gambar: x ke kanan, y ke bawah, titik utama (cx, cy) = tengah gambar.
Dua metode:
  A. Bidang tanah    : objek yang menempel di tanah -> pakai tepi BAWAH kotak (y2) dan tinggi kamera.
  B. Tinggi diketahui: objek dengan tinggi nyata relatif tetap -> pakai TINGGI kotak (piksel).
Hasil: forward Z (m di depan), lateral X (m, + = kanan), range R = sqrt(Z^2 + X^2).
"""
from __future__ import annotations

import math
from collections import defaultdict, deque
from dataclasses import dataclass
from statistics import median

# Tinggi nyata (m) objek yang tingginya relatif tetap. Ubah sesuai kebutuhan; kelas yang bervariasi = galat besar.
KNOWN_HEIGHT_M = {"person": 1.7, "car": 1.5, "vehicle": 1.5, "bus": 3.0, "truck": 3.0, "motorcycle": 1.2,
                  "bicycle": 1.1, "two_wheeler": 1.2, "furniture": 0.8, "Bollard": 0.8, "stop sign": 0.75}
# Objek di permukaan tanah -> jarak dari geometri bidang tanah.
GROUND_CLASSES = {"door", "Pothole", "Open Manhole", "curb", "Bollard", "stairs", "zebra_cross", "person", "car", "vehicle", "bus", "truck",
                  "motorcycle", "bicycle", "two_wheeler", "furniture", "bed", "toilet", "sink", "refrigerator", "potted plant",
                  "fire hydrant", "train", "tree", "escalator", "bus-stop", "pole", "C_Pole", "I_Pole"}


# ---------- panjang fokus (piksel) ----------
def focal_from_hfov(width_px: float, hfov_deg: float) -> float:
    """f = (W/2) / tan(HFOV/2)"""
    return (width_px / 2) / math.tan(math.radians(hfov_deg) / 2)


def focal_from_specs(focal_mm: float, sensor_width_mm: float, width_px: float) -> float:
    """f_px = f_mm * W / lebar_sensor_mm  (pakai lebar sensor yang benar-benar terpakai oleh gambar)."""
    return focal_mm * width_px / sensor_width_mm


def focal_from_reference(box_height_px: float, real_height_m: float, distance_m: float) -> float:
    """Kalibrasi: f = h_px * D_ref / H_ref  (objek setinggi H_ref pada jarak D_ref tampak setinggi h_px)."""
    return box_height_px * distance_m / real_height_m


@dataclass
class Camera:
    width: int
    height: int
    hfov_deg: float | None = None      # dipakai hanya jika focal_px tidak diisi
    focal_px: float | None = None      # hasil kalibrasi (lebih akurat daripada menebak HFOV)
    cam_height_m: float = 1.5          # tinggi lensa dari tanah
    pitch_deg: float = 0.0             # kemiringan kamera; positif = menunduk

    def __post_init__(self):
        if self.focal_px is None:
            if self.hfov_deg is None:
                raise ValueError("isi focal_px (hasil kalibrasi) atau hfov_deg")
            self.focal_px = focal_from_hfov(self.width, self.hfov_deg)
        self.cx, self.cy = self.width / 2, self.height / 2


# ---------- dua metode ----------
def ground_point(cam: Camera, u: float, v: float, min_depression_deg: float = 2.0, max_range_m: float = 60.0):
    """Titik jatuh sinar piksel (u, v) pada tanah datar -> (Z, X) dalam meter, atau None.

    x = (u-cx)/f, y = (v-cy)/f, phi = atan(y), theta = pitch.
    Z = h_cam / tan(theta + phi)            (jarak mendatar ke depan)
    X = x * Z / (cos(theta) - y*sin(theta)) (geser ke kanan; untuk theta=0: X = x*Z)
    """
    f, th = cam.focal_px, math.radians(cam.pitch_deg)
    x, y = (u - cam.cx) / f, (v - cam.cy) / f
    if th + math.atan(y) < math.radians(min_depression_deg):   # di atas / terlalu dekat horizon: tidak stabil
        return None
    t = cam.cam_height_m / (y * math.cos(th) + math.sin(th))   # panjang sinar sampai tanah (satuan sinar (x, y, 1))
    z, xx = t * (math.cos(th) - y * math.sin(th)), t * x
    return (z, xx) if z <= max_range_m else None


def height_point(cam: Camera, u: float, box_h_px: float, real_h_m: float, min_px: float = 8):
    """Dari tinggi kotak -> (Z, X) dalam meter, atau None.

    Z = f * H_real / h_px     (kedalaman sepanjang sumbu optik; dianggap kamera hampir sejajar horizon)
    X = (u-cx)/f * Z
    """
    if box_h_px < min_px:
        return None
    z = cam.focal_px * real_h_m / box_h_px
    return z, (u - cam.cx) / cam.focal_px * z


@dataclass
class Dist:
    forward: float   # Z (m di depan)
    lateral: float   # X (m, + = kanan)
    range: float     # R = sqrt(Z^2 + X^2)
    method: str      # "ground" | "height"


class DistanceEstimator:
    def __init__(self, cam: Camera, known_height: dict | None = None, ground: set | None = None, edge_margin: int = 2):
        self.cam = cam
        self.known_height = KNOWN_HEIGHT_M if known_height is None else known_height
        self.ground = GROUND_CLASSES if ground is None else ground
        self.edge = edge_margin

    def estimate(self, name: str, box) -> Dist | None:
        """box = (x1, y1, x2, y2) piksel. None jika jarak tidak bisa diperkirakan dengan andal."""
        x1, y1, x2, y2 = box
        u = (x1 + x2) / 2
        if name in self.ground:                                           # metode A
            g = ground_point(self.cam, u, y2)
            if g:
                return Dist(g[0], g[1], math.hypot(*g), "ground")
        h = self.known_height.get(name)
        if h and y1 > self.edge and y2 < self.cam.height - self.edge:     # metode B: kotak tidak boleh terpotong tepi
            r = height_point(self.cam, u, y2 - y1, h)
            if r:
                return Dist(r[0], r[1], math.hypot(*r), "height")
        return None


class TrackSmoother:
    """Median bergerak per ID track, supaya jarak tidak melompat antar frame."""

    def __init__(self, window: int = 5):
        self._h = defaultdict(lambda: deque(maxlen=window))

    def update(self, track_id, value: float) -> float:
        self._h[track_id].append(value)
        return median(self._h[track_id])


def selftest() -> None:
    """Proyeksikan titik dunia ke piksel, lalu pulihkan jaraknya. Memastikan rumus konsisten."""
    cam = Camera(1280, 720, hfov_deg=70, cam_height_m=1.5, pitch_deg=10)
    f, th = cam.focal_px, math.radians(cam.pitch_deg)
    for Z, X in [(2, 0), (6, 2), (12, -3), (25, 1)]:                       # titik di tanah
        zc, yc = Z * math.cos(th) + 1.5 * math.sin(th), -Z * math.sin(th) + 1.5 * math.cos(th)
        z, x = ground_point(cam, cam.cx + f * X / zc, cam.cy + f * yc / zc)
        assert abs(z - Z) < 1e-6 and abs(x - X) < 1e-6, (Z, X, z, x)
    cam0 = Camera(1280, 720, hfov_deg=70)
    box_h = cam0.focal_px * 1.7 / 8                                        # orang 1,7 m pada Z = 8 m, X = 2 m
    u = cam0.cx + cam0.focal_px * 2 / 8
    d = DistanceEstimator(cam0, ground=set()).estimate("person", (u - 40, 300, u + 40, 300 + box_h))
    assert abs(d.forward - 8) < 1e-6 and abs(d.lateral - 2) < 1e-6 and abs(d.range - math.hypot(8, 2)) < 1e-6
    assert abs(focal_from_reference(cam0.focal_px * 1.7 / 3, 1.7, 3) - cam0.focal_px) < 1e-6
    assert DistanceEstimator(cam0, ground=set()).estimate("person", (0, 0, 80, 200)) is None   # kotak menyentuh tepi atas -> ditolak
    assert ground_point(cam0, 640, 350) is None                                   # di atas horizon -> None
    print("selftest jarak OK | f = %.1f px" % cam0.focal_px)


if __name__ == "__main__":
    selftest()
