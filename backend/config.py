"""Pengaturan Pandu. Nilai-nilai di bawah dipindahkan dari sel video terakhir di notebook training (v8).
Bila Anda mengubah notebook, ubah di sini juga: tabel kelas (NAMA, PRIORITY, GROUND, KNOWN_H) dan ambang."""
import os
from pathlib import Path

# ---------- model ----------
BASE = Path(__file__).parent                                      # path relatif dihitung dari folder backend, bukan dari folder terminal
MODEL_PATH = os.getenv("MODEL_PATH", str(BASE / "best.onnx"))      # model 1
MODEL_PATH_2 = os.getenv("MODEL_PATH_2", str(BASE / "teman.onnx")) # model 2 (opsional: dilewati bila berkasnya tidak ada)
MODELS = [(MODEL_PATH, os.getenv("CONF_JSON", str(BASE / "conf_per_class.json"))),
          (MODEL_PATH_2, os.getenv("CONF_JSON_2", str(BASE / "conf_per_class_2.json")))]
MERGE_IOU = float(os.getenv("MERGE_IOU", "0.55"))                   # kotak sekelas di atas nilai ini dianggap objek yang sama
# Samakan nama kelas: "nama di model": "nama yang dipakai aplikasi". Sesuaikan dengan kelas model teman.
ALIAS = {"human": "person", "car": "vehicle", "truck": "vehicle", "bus": "vehicle",
         "motorcycle": "two_wheeler", "bicycle": "two_wheeler", "chair": "furniture", "couch": "furniture",
         "dining table": "furniture", "Dining-Tables": "furniture", "bench": "furniture",
         "C_Pole": "pole", "I_Pole": "pole", "potted-plant": "potted plant"}
IMG_SIZE = int(os.getenv("IMG_SIZE", "800"))                       # dipakai bila imgsz tidak terbaca dari best.pt
DEVICE = os.getenv("DEVICE") or None                               # "cpu", "0", "mps", dst.
CONF_DEFAULT = float(os.getenv("CONF_DEFAULT", "0.30"))            # ambang kelas yang tidak ada di conf_per_class.json

# ---------- kamera (untuk estimasi jarak) ----------
HFOV_DEG = float(os.getenv("HFOV_DEG", "70"))                      # sudut pandang horizontal
FOCAL_PX = float(os.environ["FOCAL_PX"]) if os.getenv("FOCAL_PX") else None   # hasil kalibrasi sel 12c (lebih akurat)
CALIB_WIDTH = int(os.getenv("CALIB_WIDTH", "640"))                 # lebar gambar saat FOCAL_PX dikalibrasi
CAM_HEIGHT = float(os.getenv("CAM_HEIGHT", "1.5"))                 # tinggi lensa dari tanah (m)
CAM_PITCH = float(os.getenv("CAM_PITCH", "0.0"))                   # kemiringan ke bawah (derajat)

# ---------- aturan suara (sama dengan notebook) ----------
MAX_SAY = 8.0           # objek lebih jauh dari ini tidak diumumkan (m)
URGENT_GAP = 1.0       # bahaya baru boleh memotong kalimat panjang, dengan jeda minimal sekian detik
SMOOTH_SPAN = 0.8       # jarak dihaluskan (median) hanya dari pembacaan sekian detik terakhir
MAX_ITEMS = 3           # maks. objek per kalimat
REPEAT_SEC = 5.0        # objek yang sama diumumkan ulang paling cepat sekian detik (atau jika jarak berubah > 1 m)
MIN_BOX_FRAC = 0.04     # objek tanpa jarak diumumkan jika tinggi kotaknya >= 4% tinggi frame
NODIST_RANK = 4.0       # jarak anggapan untuk mengurutkan objek tanpa jarak
MAX_SPEECH = 4.5        # durasi maksimum satu kalimat (detik)
MAX_RATE_MULT = 1.15    # batas percepatan suara; notebook 1.875 terlalu cepat untuk suara browser
CHARS_PER_SEC = float(os.getenv("CHARS_PER_SEC", "14"))   # perkiraan kecepatan suara browser pada rate 1.0

# ---------- tingkat bahaya untuk warna di layar ----------
DANGER_M = float(os.getenv("DANGER_M", "1.5"))
WARN_M = float(os.getenv("WARN_M", "3.0"))

# ---------- tabel kelas (dari notebook) ----------
KNOWN_H = {"person": 1.7, "car": 1.5, "vehicle": 1.5, "bus": 3.0, "truck": 3.0, "motorcycle": 1.2, "bicycle": 1.1,
           "two_wheeler": 1.2, "furniture": 0.8, "Bollard": 0.8, "stop sign": 0.75}
GROUND = {"door", "Pothole", "Open Manhole", "curb", "Bollard", "stairs", "zebra_cross", "person", "car", "vehicle", "bus", "truck",
          "motorcycle", "bicycle", "two_wheeler", "furniture", "bed", "toilet", "sink", "refrigerator", "potted plant",
          "fire hydrant", "train", "tree", "escalator", "bus-stop", "pole", "C_Pole", "I_Pole"}
PRIORITY = {"door": 1.2, "Pothole": 3.0, "Open Manhole": 3.0, "stairs": 3.0, "curb": 2.5, "escalator": 2.5,
            "vehicle": 2.0, "car": 2.0, "truck": 2.0, "bus": 2.0, "train": 2.0, "motorcycle": 2.0, "two_wheeler": 2.0, "bicycle": 1.8,
            "traffic light": 2.0, "stop sign": 2.0, "go": 2.0, "stop": 2.0,
            "person": 1.5, "zebra_cross": 1.5, "Bollard": 1.5, "pole": 1.5, "C_Pole": 1.5, "I_Pole": 1.5,
            "furniture": 1.2, "fire hydrant": 1.2}
NAMA = {"door": "pintu", "person": "orang", "car": "mobil", "truck": "truk", "bus": "bus", "motorcycle": "motor", "bicycle": "sepeda",
        "vehicle": "kendaraan", "two_wheeler": "kendaraan roda dua", "train": "kereta",
        "furniture": "perabot", "bed": "kasur", "toilet": "toilet", "sink": "wastafel", "tv": "televisi",
        "refrigerator": "kulkas", "potted plant": "tanaman", "tree": "pohon", "fire hydrant": "hidran",
        "stairs": "tangga", "escalator": "eskalator", "Pothole": "lubang jalan", "Open Manhole": "got terbuka",
        "Bollard": "tiang pembatas", "pole": "tiang", "C_Pole": "tiang", "I_Pole": "tiang", "curb": "trotoar tinggi",
        "zebra": "zebra cross", "zebra_cross": "zebra cross", "bus-stop": "halte", "traffic light": "lampu lalu lintas",
        "stop sign": "rambu stop",
        "go": "lampu hijau", "stop": "lampu merah"}   # sesuaikan "go"/"stop" dengan arti label di dataset
