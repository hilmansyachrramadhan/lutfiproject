export const NAV_LINKS = [
  { to: '/', label: 'Beranda' },
  { to: '/cara-kerja', label: 'Cara Kerja' },
  { to: '/tentang', label: 'Tentang' },
];
export const CTA_LINK = { to: '/aplikasi', label: 'Coba Sekarang' };

export const STATS = [
  { value: '25+', label: 'jenis objek dikenali', icon: 'tag' },
  { value: 'Hingga 2', label: 'model YOLO digabung', icon: 'layers' },
  { value: '3', label: 'sumber input: kamera, video, stream kacamata', icon: 'images' },
];

export const HOW_IT_WORKS_STEPS = [
  { title: 'Ambil gambar', desc: 'Kamera HP, kacamata ESP32-CAM, atau video contoh mengirim gambar ke server lewat WebSocket.', icon: 'camera' },
  { title: 'Deteksi & ukur jarak', desc: 'Dua model YOLO mendeteksi objek; jarak dihitung dari posisi di bidang tanah atau tinggi objek yang diketahui.', icon: 'target' },
  { title: 'Prioritaskan bahaya', desc: 'Tiap objek diberi skor prioritas dan tingkat bahaya (aman, awas, atau bahaya) berdasarkan jarak dan jenisnya.', icon: 'priority' },
  { title: 'Ucapkan & getar', desc: 'Maksimal 3 objek disebutkan per kalimat dengan suara Bahasa Indonesia, dan getar untuk objek berbahaya.', icon: 'speaker' },
];

export const PIPELINE_STAGES = [
  { title: 'Ambil gambar', detail: 'Kamera HP, kacamata ESP32-CAM, atau video contoh mengirim gambar ke server lewat WebSocket, satu frame setiap kali.', icon: 'camera' },
  { title: 'Deteksi & ukur jarak', detail: 'Hingga dua model YOLO memproses frame itu (model kedua bersifat opsional); hasilnya digabung dengan aturan IoU agar objek yang sama tidak dihitung dua kali (conf_per_class.json menentukan ambang percaya diri tiap kelas). Jarak dihitung dari posisi objek di bidang tanah, atau dari tinggi objek yang sudah diketahui bila objeknya melayang (distance_est.py).', icon: 'target' },
  { title: 'Prioritaskan bahaya', detail: 'Tiap objek diberi skor prioritas dan tingkat bahaya — aman, awas, atau bahaya — berdasarkan jarak dan jenisnya, lalu diurutkan supaya yang paling mendesak disebut lebih dulu.', icon: 'priority' },
  { title: 'Ucapkan & getar', detail: 'Maksimal 3 objek disebutkan per kalimat dengan suara Bahasa Indonesia, diucapkan ulang maksimal tiap beberapa detik atau bila jaraknya berubah jauh, dengan getar untuk objek berbahaya.', icon: 'speaker' },
];

export const CONTEXT_EXPLANATION = {
  title: 'Kesadaran konteks (indoor/outdoor & cuaca)',
  desc: 'Model terpisah mengenali apakah pengguna sedang di dalam atau di luar ruangan, serta kondisi cuaca (cerah, berawan, hujan, atau pencahayaan minim), lalu mengumumkannya sebagai info tambahan — peringatan bahaya tetap disampaikan dengan cara yang sama. Model ini opsional: bila tidak dipasang di server, bagian ini otomatis tidak muncul di aplikasi.',
};

export const ABOUT_CONTENT = {
  story: 'NavX adalah alat navigasi asistif untuk pengguna low vision, dipakai lewat kamera HP atau kacamata pintar berbasis ESP32-CAM. Sistem mendeteksi rintangan di depan pengguna lalu mengucapkannya dalam Bahasa Indonesia. NavX membantu, tetapi tidak menggantikan tongkat atau pendamping.',
  accessibilityCommitment: 'Teks aplikasi dan peringatan memakai huruf Atkinson Hyperlegible, yang dirancang khusus agar lebih mudah dibedakan untuk pengguna low vision; judul halaman memakai Lexend untuk keterbacaan di ukuran besar. Warna tetap kontras tinggi, dan setiap tingkat peringatan (aman, awas, bahaya) juga punya bentuk ikon yang berbeda, bukan cuma warna berbeda — supaya pesan tetap jelas meski warnanya sulit dibedakan.',
  credits: 'Proyek NavX.',
};

export const FEATURES = [
  { title: 'Hingga dua model digabung', desc: 'Hasil hingga dua model YOLO digabung dengan aturan IoU agar deteksi lebih lengkap tanpa duplikat; model kedua opsional.', icon: 'layers' },
  { title: '25+ jenis objek', desc: 'Dari lubang jalan dan tangga sampai kendaraan dan pintu, dengan nama yang diucapkan dalam Bahasa Indonesia.', icon: 'tag' },
  { title: 'Kesadaran konteks', desc: 'Model terpisah mengenali indoor/outdoor dan cuaca, lalu mengumumkannya sebagai info tambahan di samping peringatan bahaya.', icon: 'compass' },
  { title: 'Tiga sumber gambar', desc: 'Kamera langsung, video contoh untuk pameran, atau stream dari kacamata ESP32-CAM.', icon: 'images' },
  { title: 'Suara & getar', desc: 'Peringatan diucapkan otomatis dalam Bahasa Indonesia, dengan getar untuk bahaya dan bip arah kiri/kanan.', icon: 'speaker' },
  { title: 'Mode pameran', desc: 'Layar kiosk memutar video dan membacakan deteksi otomatis, tanpa tombol — cukup satu sentuhan awal untuk mengaktifkan suara.', icon: 'monitor' },
];
