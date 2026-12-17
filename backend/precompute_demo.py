"""Hitung deteksi, jarak, dan keputusan suara untuk video pameran SEKALI saja, simpan ke demo.json.

Halaman web memutar demo.mp4 sambil membaca demo.json menurut waktu video, jadi kotak, jarak, dan suara
selalu pas dengan gambar (tanpa delay jaringan/inferensi) dan server tidak terbebani pengunjung.
Jalankan lagi setiap kali demo.mp4, best.pt, atau aturan di config.py/narrator.py berubah.

Pakai (dari folder backend, best.pt dan conf_per_class.json ada di sini):
    python precompute_demo.py ../frontend/public/demo.mp4
    python precompute_demo.py video.mp4 -o ../frontend/public/demo.json --fps 10 --rate 0.9
"""
import argparse
import json
from pathlib import Path

import cv2

from detector import Detector
from narrator import Session


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("-o", "--out", help="default: demo.json di folder yang sama dengan video")
    ap.add_argument("--fps", type=float, default=10, help="jumlah hasil per detik video (default 10)")
    ap.add_argument("--rate", type=float, default=0.9, help="kecepatan suara yang diasumsikan untuk jeda antar kalimat")
    ap.add_argument("--boost", type=float, default=1.0, help="sensitivitas (< 1 lebih banyak objek, > 1 lebih ketat)")
    a = ap.parse_args()

    out = Path(a.out) if a.out else Path(a.video).with_name("demo.json")
    cap = cv2.VideoCapture(a.video)
    if not cap.isOpened():
        raise SystemExit(f"Video tidak bisa dibuka: {a.video}")
    src_fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    step = max(1, round(src_fps / a.fps))

    det, sess = Detector(), Session()
    sess.rate, sess.boost = a.rate, a.boost
    frames, i, size = [], 0, [0, 0]
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        if i % step == 0:
            t = i / src_fps
            h, w = frame.shape[:2]
            size = [w, h]
            r = sess.process(det.infer(frame, a.boost), w, h, t)   # waktu video dipakai sebagai "now"
            r.update(sess.ctx.update(frame, t))                    # konteks indoor/outdoor + cuaca
            r.pop("type", None)
            r["t"] = round(t, 3)
            frames.append(r)
            if len(frames) % 50 == 0:
                print(f"  {i}/{total} frame, {sum(1 for f in frames if f['speech'])} ucapan")
        i += 1
    cap.release()

    data = {"fps": round(src_fps / step, 2), "duration": round(i / src_fps, 2), "size": size, "frames": frames}
    out.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    spoken = [f for f in frames if f["speech"]]
    print(f"Selesai: {len(frames)} hasil, {len(spoken)} ucapan -> {out} ({out.stat().st_size // 1024} KB)")
    for f in spoken[:8]:
        print(f"  {f['t']:6.1f} dtk  {f['speech']['text']}")


if __name__ == "__main__":
    main()
