# Pandu – navigasi asistif untuk kacamata

React (UI) + FastAPI (inferensi YOLO `best.pt`) lewat WebSocket.

## Menjalankan

```bash
# 1. Backend
cd backend
cp /path/ke/best.pt /path/ke/conf_per_class.json .
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000
# cek nama kelas model: http://localhost:8000/api/health

# 2. Frontend
cd ../frontend
npm install
npm run dev                     # buka https://<IP-laptop>:5173 dari HP (terima peringatan sertifikat)
```

HTTPS wajib agar HP boleh memakai kamera. Proxy Vite meneruskan `/ws` ke FastAPI, jadi backend tidak perlu HTTPS.

## Logika deteksi dan suara (dari notebook v8)

Backend memakai logika yang sama dengan sel video terakhir di notebook `yolo26_assistive_navigation_training_v8`:
ambang per kelas (`conf_per_class.json`), jarak dengan bidang tanah / tinggi objek (`distance_est.py`, disalin apa adanya),
prioritas bahaya, maksimal 3 objek per kalimat, ulang tiap 5 detik atau bila jarak berubah > 1 m, dan kalimat dipersingkat
agar muat 3 detik. Semua angka dan tabel kelas (`NAMA`, `PRIORITY`, `GROUND`, `KNOWN_H`) ada di `backend/config.py`.
Kalau notebook diperbaiki, ubah di `config.py` (tabel) dan `narrator.py` (aturan).

Beda dengan notebook: suara tidak dibuat server (espeak-ng menjadi wav). Server hanya menentukan kalimat dan kapan
diucapkan, lalu browser pengunjung yang mengucapkannya dengan suara bahasa Indonesia. Pelacak objek memakai IoU sederhana
per koneksi, bukan `model.track()`, agar banyak pengunjung tidak saling mengacaukan.

**Berkas yang perlu Anda taruh di `backend/`:** `best.pt` dan `conf_per_class.json` (dari sel 9c; tanpanya semua kelas memakai ambang 0,30).

**Variabel yang bisa diatur** (contoh: `HFOV_DEG=62 FOCAL_PX=900 uvicorn main:app ...`):
`HFOV_DEG`, `FOCAL_PX` + `CALIB_WIDTH` (hasil kalibrasi sel 12c), `CAM_HEIGHT`, `CAM_PITCH`, `CONF_DEFAULT`, `DEVICE`, `CHARS_PER_SEC`.
Cek kelas model dan kelas yang belum punya nama Indonesia di `http://localhost:8000/api/health`.

## Mode pameran dan hosting

**Video tetap + kamera langsung.** Halaman punya dua sumber: *Video contoh* (`frontend/public/demo.mp4`, diputar berulang dan dideteksi otomatis) dan *Kamera saya*. Video langsung jalan saat halaman dibuka. Untuk kamera, pengunjung cukup menyentuh layar pembuka satu kali, lalu kamera menyala dan deteksi + suara berjalan terus tanpa tombol lagi.

Satu sentuhan itu tidak bisa dilewati: browser hanya mengizinkan suara (speech synthesis) dan kamera setelah ada interaksi pengguna.

**URL siap pakai**
- `https://domain-anda/` : layar pembuka, lalu kamera
- `https://domain-anda/?mode=video` : langsung memutar video contoh
- `https://domain-anda/?kiosk=1` : mode layar pameran (video otomatis, tanpa tombol, tanpa pemilih mode)

Untuk layar pameran, sentuh layar sekali saat membuka agar suara aktif. Menjalankan Chrome dengan `--kiosk --autoplay-policy=no-user-gesture-required` membantu autoplay media, tetapi belum tentu cukup untuk suara, jadi uji dulu di perangkat pameran.

**Hosting (satu server)**
```bash
cp /path/best.pt /path/conf_per_class.json backend/
cp /path/video.mp4 frontend/public/demo.mp4
docker build -t pandu .
docker run -p 8000:8000 pandu
```
Deploy image ini ke layanan yang memberi HTTPS (Render, Railway, Fly.io, atau VPS dengan Caddy/Nginx). HTTPS wajib agar kamera HP jalan, dan WebSocket otomatis memakai `wss`. Tanpa Docker: `cd frontend && npm run build`, lalu jalankan uvicorn di `backend/`, yang akan melayani `frontend/dist`.

Server memproses satu frame dalam satu waktu, jadi banyak pengunjung serentak akan membuat deteksi lebih lambat. Untuk pameran ramai, pakai server dengan GPU (`DEVICE=0`).

**Video contoh:** pakai video asli (tanpa kotak dan tanpa suara) sebagai `demo.mp4`. Kotak, jarak, dan suara digambar langsung oleh web. Video hasil notebook (`hasil_jarak.mp4`) sudah berisi kotak dan suara espeak, jadi akan terdengar ganda.

## Video pameran tanpa delay (demo.json)

Deteksi langsung lewat jaringan selalu tertinggal dari gambar: setiap frame harus dikirim, diproses, dan dikirim balik, sementara video
terus berjalan. Bila server hanya sanggup 2-3 frame per detik, kotak dan suara menunjuk kejadian 0,5-2 detik lalu, sehingga objek yang
sudah lewat masih disebut. Untuk video yang tetap, hasilnya sebaiknya dihitung sekali di awal:

```bash
cd backend      # best.pt dan conf_per_class.json ada di sini
python precompute_demo.py ../frontend/public/demo.mp4     # menghasilkan ../frontend/public/demo.json
```

Halaman memutar `demo.mp4` sambil membaca `demo.json` menurut waktu video, jadi kotak, jarak, dan suara selalu pas dengan gambar, tanpa beban
server, dan banyak pengunjung bisa membuka sekaligus. Jalankan ulang perintah itu setiap kali video, `best.pt`, atau aturan suara berubah.
Pada video ini slider sensitivitas dan kecepatan suara tidak berpengaruh (sudah tertanam di demo.json; ubah dengan `--boost` dan `--rate`).

## Kamera langsung: mengurangi delay

- Status di pojok kanan atas kini menampilkan fps dan latensi (ms). Bila latensi di atas sekitar 500 ms, deteksi akan terasa tertinggal.
- Hasil yang butuh lebih dari 2 detik di jalan tidak diucapkan lagi (objeknya mungkin sudah lewat).
- Jarak dihaluskan dari pembacaan 0,8 detik terakhir, bukan 5 frame (di web 5 frame bisa berarti 1-2 detik).
- Peringatan bahaya baru boleh memotong kalimat yang sedang diucapkan (`URGENT_GAP` di `config.py`).
- Kalimat panjang dengan suara lambat menahan pengumuman berikutnya. Bila terasa lambat, naikkan kecepatan suara, atau kecilkan `MAX_ITEMS` dan `MAX_SPEECH` di `config.py`.
- Mempercepat server: `INFER_SIZE=640` (lebih cepat, sedikit kurang akurat untuk objek kecil seperti lubang), `DEVICE=0` bila ada GPU.

## Hosting di Vercel (2 Project dari 1 Repo)

Aplikasi ini sudah disesuaikan agar seluruhnya (Frontend + Backend Python ONNX) bisa di-hosting gratis di Vercel Hobby lewat HTTP stateless (`POST /api/detect`) tanpa WebSocket dan tanpa OpenCV di runtime server:

1. **Deploy Project #1 — Backend (`backend/`)**:
   - Di Vercel Dashboard: **Add New -> Project** -> import repo ini -> set **Root Directory** = `backend`.
   - Vercel otomatis mendeteksi FastAPI (`backend/main.py`) dan memakai `backend/vercel.json` (`regions: ["sin1"]`) serta `backend/.vercelignore`.
   - Setelah deploy selesai, uji `https://<domain-backend>.vercel.app/api/health`.
2. **Deploy Project #2 — Frontend (`frontend/`)**:
   - Di Vercel Dashboard: **Add New -> Project** -> import repo yang sama -> set **Root Directory** = `frontend` (Framework Preset: **Vite**).
   - Tambahkan Environment Variable bertipe **Config**: `VITE_SERVER_URL` = `https://<domain-backend>.vercel.app` *(tanpa garis miring di akhir)*.
   - *(Opsional same-origin tanpa CORS)*: Anda juga bisa menambahkan rewrite `"/api/(.*)" -> "https://<domain-backend>.vercel.app/api/$1"` di `frontend/vercel.json` dan mengosongkan `VITE_SERVER_URL`.
   - Klik **Deploy** dan uji halaman `/aplikasi`.
