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

export const PIPELINE_STAGES = [
  { title: 'Ambil gambar', detail: 'Kamera HP, kacamata ESP32-CAM, atau video contoh mengirim gambar ke server lewat WebSocket, satu frame setiap kali.' },
  { title: 'Deteksi & ukur jarak', detail: 'Dua model YOLO memproses frame itu; hasilnya digabung dengan aturan IoU agar objek yang sama tidak dihitung dua kali (conf_per_class.json menentukan ambang percaya diri tiap kelas). Jarak dihitung dari posisi objek di bidang tanah, atau dari tinggi objek yang sudah diketahui bila objeknya melayang (distance_est.py).' },
  { title: 'Prioritaskan bahaya', detail: 'Tiap objek diberi skor prioritas dan tingkat bahaya — aman, awas, atau bahaya — berdasarkan jarak dan jenisnya, lalu diurutkan supaya yang paling mendesak disebut lebih dulu.' },
  { title: 'Ucapkan & getar', detail: 'Maksimal 3 objek disebutkan per kalimat dengan suara Bahasa Indonesia, diucapkan ulang maksimal tiap beberapa detik atau bila jaraknya berubah jauh, dengan getar untuk objek berbahaya.' },
];

export const CONTEXT_EXPLANATION = {
  title: 'Kesadaran konteks (indoor/outdoor & cuaca)',
  desc: 'Model terpisah mengenali apakah pengguna sedang di dalam atau di luar ruangan, serta kondisi cuaca (cerah, berawan, hujan, atau pencahayaan minim), lalu menyesuaikan cara peringatan disampaikan. Ini perangkat opsional: bila modelnya tidak dipasang di server, bagian ini otomatis tidak muncul di aplikasi — bukan kekurangan, tapi desain yang memang bisa berjalan tanpanya.',
};

export const ABOUT_CONTENT = {
  story: 'Pandu adalah alat navigasi asistif untuk pengguna low vision, dipakai lewat kamera HP atau kacamata pintar berbasis ESP32-CAM. Sistem mendeteksi rintangan di depan pengguna lalu mengucapkannya dalam Bahasa Indonesia. Pandu membantu, tetapi tidak menggantikan tongkat atau pendamping.',
  accessibilityCommitment: 'Seluruh antarmuka memakai huruf Atkinson Hyperlegible, yang dirancang khusus agar lebih mudah dibedakan untuk pengguna low vision, dengan kontras tinggi di setiap halaman. Setiap tingkat peringatan (aman, awas, bahaya) juga punya bentuk ikon yang berbeda, bukan cuma warna berbeda — supaya pesan tetap jelas meski warnanya sulit dibedakan.',
  credits: 'Proyek Pandu.',
};

export const FEATURES = [
  { title: 'Dua model digabung', desc: 'Hasil dua model YOLO digabung dengan aturan IoU agar deteksi lebih lengkap tanpa duplikat.' },
  { title: '30+ jenis rintangan', desc: 'Dari lubang jalan dan tangga sampai kendaraan dan pintu, dengan nama yang diucapkan dalam Bahasa Indonesia.' },
  { title: 'Kesadaran konteks', desc: 'Model terpisah mengenali indoor/outdoor dan cuaca, lalu menyesuaikan cara peringatan disampaikan.' },
  { title: 'Tiga sumber gambar', desc: 'Kamera langsung, video contoh untuk pameran, atau stream dari kacamata ESP32-CAM.' },
  { title: 'Suara & getar', desc: 'Peringatan diucapkan otomatis dalam Bahasa Indonesia, dengan getar untuk bahaya dan bip arah kiri/kanan.' },
  { title: 'Mode pameran', desc: 'Layar kiosk memutar video dan membacakan deteksi otomatis, tanpa tombol dan tanpa disentuh.' },
];
