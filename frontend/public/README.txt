Letakkan di folder ini:
  demo.mp4   video pameran (H.264, 720p, 10-30 detik, di bawah 20 MB), video ASLI tanpa kotak dan tanpa suara
  demo.json  dibuat dengan:  cd backend && python precompute_demo.py ../frontend/public/demo.mp4
Tanpa demo.json, video tetap dideteksi langsung lewat server (bisa tertinggal bila server lambat).
