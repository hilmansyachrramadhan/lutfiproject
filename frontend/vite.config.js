import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';

// HTTPS dibutuhkan agar kamera & suara bisa dipakai dari HP lewat Wi-Fi.
// Proxy /ws meneruskan WebSocket ke FastAPI sehingga tidak perlu sertifikat di backend.
export default defineConfig({
  plugins: [react(), basicSsl()],
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/ws': { target: 'ws://localhost:8000', ws: true },
      '/api': 'http://localhost:8000',
    },
  },
});
