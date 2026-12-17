---
title: NavX Backend
emoji: 🦾
colorFrom: blue
colorTo: indigo
sdk: docker
app_port: 7860
pinned: false
---

# NavX Backend

API FastAPI untuk NavX — navigasi asistif berbasis computer vision. Menyediakan WebSocket deteksi
(`/ws/detect`, `/ws/stream`) dan endpoint kesehatan (`/api/health`).

Frontend (React/Vite) di-deploy terpisah (mis. Vercel) dan terhubung ke Space ini lewat pengaturan
`serverUrl` / env `VITE_SERVER_URL`, diarahkan ke URL Space ini (`https://<user>-<space>.hf.space`).
