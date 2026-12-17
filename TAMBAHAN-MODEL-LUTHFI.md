# Tambahan: model indoor/outdoor + cuaca (smart_glasses.onnx)

Salin semua isi folder WebCP di zip ini ke folder WebCP Anda (pilih Replace bila ditanya).
Tidak ada paket baru. Restart backend (Ctrl+C lalu `uvicorn main:app --host 0.0.0.0 --port 8000`); frontend (npm run dev) otomatis memuat ulang.

Cek: http://localhost:8000/api/health harus berisi "context_model": true.

Pengaturan (variabel lingkungan, opsional): CONTEXT_MODEL, CONTEXT_CONF (0,80), CONTEXT_STABLE (5),
CONTEXT_MIN_GAP (10 detik), CONTEXT_REPEAT_SEC (0 = tidak mengulang bila konteks sama).
