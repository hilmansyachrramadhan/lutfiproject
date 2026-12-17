import { useCallback, useEffect, useRef, useState } from 'react';
import { useSettings } from '../hooks/useSettings';
import { useDetector } from '../hooks/useDetector';
import { useFeedback } from '../hooks/useFeedback';
import StatusBanner from '../components/StatusBanner';
import ContextChip from '../components/ContextChip';
import ZoneRadar from '../components/ZoneRadar';
import CameraView from '../components/CameraView';
import SettingsSheet from '../components/SettingsSheet';
import SessionStats from '../components/SessionStats';
import { useSessionStats } from '../hooks/useSessionStats.js';
import navxLogo from '../assets/navx-logo.png';
import { KIOSK, getForcedMode } from '../lib/urlParams.js';

const ERRORS = {
  'camera-denied': 'Izin kamera ditolak. Izinkan kamera di pengaturan browser, lalu coba lagi.',
  'camera-failed': 'Kamera tidak bisa dibuka. Pastikan kamera tidak dipakai aplikasi lain.',
  'video-failed': 'Video contoh tidak bisa diputar. Letakkan file demo.mp4 di folder public.',
  'stream-open': 'Stream kacamata tidak bisa dibuka. Periksa alamat stream dan Wi-Fi kacamata.',
  'stream-lost': 'Stream kacamata terputus. Periksa baterai dan Wi-Fi kacamata.',
  server: 'Server tidak bisa dihubungi. Mencoba menyambung lagi.',
};
const STATUS_LABEL = { idle: 'Siap', connecting: 'Menghubungkan', live: 'Aktif', error: 'Gangguan' };
const MODES = [['video', 'Hasil video project'], ['camera', 'Coba kamera live']];
const SCENARIOS = [
  ['demo', 'Trotoar dan penyeberangan', 'Pejalan kaki, tiang, dan kendaraan di luar ruangan.'],
  ['indoor', 'Koridor dan tangga', 'Pintu, tangga, dan perabot di dalam ruangan.'],
];

function bannerOf(det, source) {
  if (det.status === 'idle') return { level: 'idle', text: 'Sistem siap. Putar video demo atau aktifkan kamera.' };
  if (det.status === 'connecting') return { level: 'idle', text: 'Menghubungkan ke server…' };
  if (det.status === 'error') return { level: 'error', text: ERRORS[det.error] ?? ERRORS.server };
  if (!det.result) return { level: 'idle', text: source === 'video' ? 'Memutar video contoh…' : 'Menunggu gambar dari kamera…' };
  return { level: det.result.level, text: det.result.message };
}

export default function AppPage() {
  // Dibekukan untuk masa hidup komponen ini (bukan konstanta modul): setiap kali
  // AppPage dipasang ulang (mis. pindah halaman lalu kembali ke /aplikasi), nilainya
  // dibaca ulang dari URL saat itu lewat getForcedMode().
  const [FORCED] = useState(() => getForcedMode());
  const [settings, update] = useSettings(FORCED);
  const det = useDetector();
  const fb = useFeedback(settings);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [log, setLog] = useState([]);
  const [statLog, setStatLog] = useState([]); // sama isinya dengan log, tapi tidak pernah dipotong — dasar hitungan statistik sesi
  const [sessionId, setSessionId] = useState(0); // bertambah tiap begin() benar-benar memulai sesi baru
  const [paused, setPaused] = useState(false);
  const [unlocked, setUnlocked] = useState(() => navigator.userActivation?.hasBeenActive ?? false);
  const bootRef = useRef(false);

  const running = det.status !== 'idle';
  const banner = bannerOf(det, settings.source);
  const detections = det.result?.detections ?? [];
  const isVideo = settings.source === 'video';
  const stats = useSessionStats(statLog, running, sessionId);

  // Satu sentuhan membuka izin suara browser, lalu memulai sumber yang dipilih.
  const begin = useCallback((patch = {}) => {
    const next = { ...settings, ...patch };
    update(patch);
    setUnlocked(true);
    setPaused(false);
    setLog([]);
    setStatLog([]);
    setSessionId((id) => id + 1);
    fb.reset();
    fb.speak(next.source === 'video' ? 'Memutar video demo.' : 'Pandu aktif. Arahkan kamera ke depan.');
    det.start(next);
  }, [settings, update, det, fb]);

  const stop = () => { det.stop(); fb.reset(); };
  const switchMode = (source) => {
    if (source === settings.source) return;
    stop();
    setLog([]);
    setStatLog([]);
    update({ source });
  };
  const togglePause = () => {
    const v = det.videoRef.current;
    if (v.paused) v.play(); else { v.pause(); fb.reset(); }
  };
  const toggleVoice = () => {
    if (settings.voice) fb.reset();
    update({ voice: !settings.voice });
  };

  // Mode video: langsung berjalan saat halaman dibuka (video bisu boleh autoplay)
  useEffect(() => {
    if (bootRef.current) return;
    bootRef.current = true;
    if (FORCED === 'video') det.start(settings);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Sentuhan pertama di mana saja mengaktifkan suara (aturan browser)
  useEffect(() => {
    if (unlocked || !running) return;
    const h = () => {
      setUnlocked(true);
      fb.reset();
      if (settings.voice) fb.speak('Suara aktif.');
    };
    window.addEventListener('pointerdown', h, { once: true });
    window.addEventListener('keydown', h, { once: true });
    return () => { window.removeEventListener('pointerdown', h); window.removeEventListener('keydown', h); };
  }, [unlocked, running]); // eslint-disable-line react-hooks/exhaustive-deps

  // Umumkan hasil baru. `log` (tampilan, dipotong 6 terbaru) dan `statLog` (statistik
  // sesi, tidak pernah dipotong) ditambah bersamaan dari kejadian yang sama.
  useEffect(() => {
    if (!det.result) return;
    const msg = fb.handle(det.result);
    if (msg) {
      setLog((l) => [{ id: Date.now(), text: msg, level: det.result.level, at: new Date() }, ...l].slice(0, 6));
      setStatLog((l) => [...l, { level: det.result.level }]);
    }
  }, [det.result]); // eslint-disable-line react-hooks/exhaustive-deps

  // Hentikan suara/audio yang masih berjalan bila pengguna pindah ke halaman lain.
  useEffect(() => () => fb.reset(), []); // eslint-disable-line react-hooks/exhaustive-deps

  // Umumkan gangguan, lalu coba menyambung lagi otomatis (penting untuk pameran yang dibiarkan menyala)
  useEffect(() => {
    if (det.status !== 'error') return;
    fb.speak(ERRORS[det.error] ?? ERRORS.server, { interrupt: true });
    fb.vibrate('danger');
    const retryable = ['server', 'stream-lost'].includes(det.error) && true;
    if (!retryable) return;
    const t = setTimeout(() => det.start(settings), 3000);
    return () => clearTimeout(t);
  }, [det.status, det.error]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { det.sendConfig({ boost: settings.boost, rate: settings.rate }); }, [settings.boost, settings.rate]); // eslint-disable-line react-hooks/exhaustive-deps

  // Jaga layar tetap menyala selama navigasi
  useEffect(() => {
    if (!running || !('wakeLock' in navigator)) return;
    let lock;
    navigator.wakeLock.request('screen').then((l) => { lock = l; }).catch(() => {});
    return () => { lock?.release(); };
  }, [running]);

  const testVoice = () => {
    fb.beep('kiri', 'warning');
    setTimeout(() => fb.beep('kanan', 'warning'), 500);
    fb.speak('Halo, ini suara Pandu. Lubang jalan kiri 3 meter, orang depan 2 meter.', { interrupt: true });
  };

  // Di luar mode kiosk, /aplikasi sudah dibungkus <main> oleh Layout — pakai <div> di sini
  // supaya tidak ada dua landmark "main" bersarang. Mode kiosk tidak punya Layout sama
  // sekali, jadi butuh <main>-nya sendiri.
  const Shell = KIOSK ? 'main' : 'div';

  return (
    <>
      <Shell className={`app ${KIOSK ? 'app--kiosk' : ''}`}>
        <header className="top">
          <h1 className="brand"><img src={navxLogo} alt="NavX" className="brand-logo" /><small>Navigasi bantu berbasis computer vision</small></h1>
          {!KIOSK && (
            <div className="modes" role="radiogroup" aria-label="Mode aplikasi">
              {MODES.map(([k, label]) => (
                <button key={k} type="button" role="radio" aria-checked={settings.source === k} onClick={() => switchMode(k)}>{label}</button>
              ))}
            </div>
          )}
          <button type="button" className={`pill ${settings.voice ? 'pill--on' : ''}`} aria-pressed={settings.voice} onClick={toggleVoice}>
            {settings.voice ? 'Suara aktif' : 'Suara mati'}
          </button>
        </header>

        <p className="intro">Tonton hasil uji lapangan, atau coba deteksi rintangan langsung dari kamera perangkat Anda. Pandu membantu, tetapi tidak menggantikan tongkat atau pendamping.</p>

        <div className="layout">
          <div className="col">
            <StatusBanner level={banner.level} text={banner.text} voice={settings.voice} />
            <ContextChip context={det.result?.context} active={det.status === 'live'} />

            <CameraView videoRef={det.videoRef} source={settings.source} frame={det.frame} detections={detections}
                        live={det.status === 'live'} show={settings.preview || isVideo} onPaused={setPaused}>
              {(!running || det.status === 'error') && (
                <div className="start">
                  <h2>{isVideo ? 'Demo hasil pengujian' : 'Uji coba dengan kamera Anda'}</h2>
                  <p>{isVideo ? 'Putar video untuk melihat deteksi, jarak, dan panduan suara.' : 'Arahkan kamera ke depan. Sistem akan menyebutkan rintangan yang terdeteksi.'}</p>
                  <button type="button" className="btn btn--main" onClick={() => begin()}>{isVideo ? 'Putar video' : 'Aktifkan kamera'}</button>
                </div>
              )}
            </CameraView>

            {!KIOSK && (
              <div className="controls">
                {running && <button type="button" className="btn" onClick={stop}>{isVideo ? 'Hentikan video' : 'Matikan kamera'}</button>}
                {running && isVideo && <button type="button" className="btn" onClick={togglePause}>{paused ? 'Lanjutkan' : 'Jeda'}</button>}
                {running && settings.source === 'camera' && (
                  <button type="button" className="btn" onClick={() => begin({ facing: settings.facing === 'user' ? 'environment' : 'user' })}>Balik kamera</button>
                )}
                <button type="button" className="btn" onClick={fb.repeat}>Ulangi pesan</button>
                <button type="button" className="btn" onClick={() => setSheetOpen(true)}>Pengaturan</button>
              </div>
            )}

            {isVideo && !KIOSK && (
              <div className="scenarios">
                {SCENARIOS.map(([k, title, desc]) => (
                  <button key={k} type="button" aria-pressed={settings.scenario === k} onClick={() => begin({ scenario: k })}>
                    <strong>{title}</strong><span>{desc}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <aside className="col">
            <section className="card">
              <h2>Log deteksi real-time</h2>
              {detections.length === 0 ? <p className="empty">Belum ada objek terdeteksi.</p> : (
                <ul>
                  {detections.slice(0, 6).map((d, i) => (
                    <li key={i} className={`det det--${d.level}`}>
                      <div><strong>{d.label}</strong><span>Posisi {d.zone}, keyakinan {Math.round(d.conf * 100)}%</span></div>
                      <b>{d.near ? 'dekat' : d.distance != null ? `${d.distance.toFixed(1)} m` : '-'}</b>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <ZoneRadar zones={det.result?.zones} detections={detections} />

            <SessionStats {...stats} />

            {!KIOSK && (
              <section className="card">
                <h2>Parameter sistem</h2>
                <label className="field">
                  Ambang deteksi: {settings.boost.toFixed(1)}x
                  <input type="range" min="0.6" max="1.4" step="0.1" value={settings.boost} disabled={det.mode === 'timeline'}
                         onChange={(e) => update({ boost: Number(e.target.value) })} />
                  <small>{det.mode === 'timeline' ? 'Video ini memakai hasil yang sudah dihitung, jadi ambang tidak berpengaruh.' : 'Pengali ambang tiap kelas. Lebih kecil berarti lebih banyak deteksi.'}</small>
                </label>
              </section>
            )}

            <section className="card">
              <h2>Peringatan terakhir</h2>
              {log.length === 0 ? <p className="empty">Belum ada peringatan.</p> : (
                <ul>
                  {log.map((e) => (
                    <li key={e.id} className={`det det--${e.level}`}><div><strong>{e.text}</strong><span>{e.at.toLocaleTimeString('id-ID')}</span></div></li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
      </Shell>

      <SettingsSheet open={sheetOpen} onClose={() => setSheetOpen(false)} settings={settings}
                     update={update} onTestVoice={testVoice} running={running} />
    </>
  );
}
