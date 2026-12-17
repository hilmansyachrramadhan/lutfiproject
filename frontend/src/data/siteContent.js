export const NAV_LINKS = [
  { to: '/', label: 'Beranda' },
  { to: '/cara-kerja', label: 'Cara Kerja' },
  { to: '/tentang', label: 'Tentang' },
];
export const CTA_LINK = { to: '/aplikasi', label: 'Coba Sekarang' };

export const STATS = [
  { value: '30+', label: 'jenis rintangan dikenali' },
  { value: '2', label: 'model YOLO digabung' },
  { value: '3', label: 'sumber input: kamera, video, stream kacamata' },
];

export const HOW_IT_WORKS_STEPS = [
  { title: 'Ambil gambar', desc: 'Kamera HP, kacamata ESP32-CAM, atau video contoh mengirim gambar ke server lewat WebSocket.' },
  { title: 'Deteksi & ukur jarak', desc: 'Dua model YOLO mendeteksi objek; jarak dihitung dari posisi di bidang tanah atau tinggi objek yang diketahui.' },
  { title: 'Prioritaskan bahaya', desc: 'Tiap objek diberi skor prioritas dan tingkat bahaya (aman, awas, atau bahaya) berdasarkan jarak dan jenisnya.' },
  { title: 'Ucapkan & getar', desc: 'Maksimal 3 objek disebutkan per kalimat dengan suara Bahasa Indonesia, dan getar untuk objek berbahaya.' },
];

export const FEATURES = [
  { title: 'Dua model digabung', desc: 'Hasil dua model YOLO digabung dengan aturan IoU agar deteksi lebih lengkap tanpa duplikat.' },
  { title: '30+ jenis rintangan', desc: 'Dari lubang jalan dan tangga sampai kendaraan dan pintu, dengan nama yang diucapkan dalam Bahasa Indonesia.' },
  { title: 'Kesadaran konteks', desc: 'Model terpisah mengenali indoor/outdoor dan cuaca, lalu menyesuaikan cara peringatan disampaikan.' },
  { title: 'Tiga sumber gambar', desc: 'Kamera langsung, video contoh untuk pameran, atau stream dari kacamata ESP32-CAM.' },
  { title: 'Suara & getar', desc: 'Peringatan diucapkan otomatis dalam Bahasa Indonesia, dengan getar untuk bahaya dan bip arah kiri/kanan.' },
  { title: 'Mode pameran', desc: 'Layar kiosk memutar video dan membacakan deteksi otomatis, tanpa tombol dan tanpa disentuh.' },
];
