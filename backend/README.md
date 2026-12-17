# NavX Backend

API FastAPI untuk NavX — navigasi asistif berbasis computer vision. Menyediakan WebSocket deteksi
(`/ws/detect`, `/ws/stream`) dan endpoint kesehatan (`/api/health`). Inferensi pakai onnxruntime murni
(tanpa torch/ultralytics), jadi image Docker-nya kecil (~300-400MB) dan muat di tier gratis kecil.

Dibungkus sebagai Docker container (lihat `Dockerfile`, expose port 7860) sehingga bisa dideploy ke
host mana pun yang mendukung Docker + WebSocket (Koyeb, Render, Cloud Run, dll).

Frontend (React/Vite) di-deploy terpisah (mis. Vercel) dan terhubung ke backend ini lewat pengaturan
`serverUrl` / env `VITE_SERVER_URL`, diarahkan ke URL publik backend ini.
