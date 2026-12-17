const params = new URLSearchParams(location.search);
export const KIOSK = params.get('kiosk') === '1';

// Dibaca ulang tiap kali dipanggil (bukan konstanta beku), supaya nilainya benar
// setiap kali AppPage dipasang — termasuk saat pengguna pindah ke halaman lain lalu
// kembali ke /aplikasi tanpa parameter ?mode= di URL baru itu.
export function getForcedMode() {
  const current = new URLSearchParams(location.search).get('mode');
  if (current === 'camera' || current === 'video') return current;
  return KIOSK ? 'video' : null;
}
