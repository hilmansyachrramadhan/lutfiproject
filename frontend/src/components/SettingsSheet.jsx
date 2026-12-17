import { useEffect, useRef } from 'react';

export default function SettingsSheet({ open, onClose, settings, update, onTestVoice, running }) {
  const ref = useRef(null);

  useEffect(() => {
    const d = ref.current;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const bind = (key) => ({
    checked: settings[key],
    onChange: (e) => update({ [key]: e.target.checked }),
  });
  const range = (key) => ({
    value: settings[key],
    onChange: (e) => update({ [key]: Number(e.target.value) }),
  });

  return (
    <dialog ref={ref} className="sheet" onClose={onClose} aria-labelledby="sheet-title">
      <div className="sheet__body">
        <h2 id="sheet-title">Pengaturan</h2>

        <label className="check"><input type="checkbox" {...bind('voice')} /> Bacakan peringatan dengan suara</label>
        <fieldset className="field">
          <legend>Mesin suara</legend>
          {[['auto', 'Otomatis (browser, server bila tidak ada suara Indonesia)'],
            ['browser', 'Suara browser'],
            ['server', 'Suara server (espeak-ng, sama dengan notebook)']].map(([k, label]) => (
            <label key={k} className="check">
              <input type="radio" name="engine" checked={settings.engine === k} onChange={() => update({ engine: k })} />
              {label}
            </label>
          ))}
        </fieldset>
        <label className="field">
          Kecepatan suara: {settings.rate.toFixed(1).replace('.', ',')}x
          <input type="range" min="0.6" max="1.4" step="0.1" {...range('rate')} />
        </label>
        <label className="check"><input type="checkbox" {...bind('beep')} /> Bunyi bip kiri atau kanan sesuai arah objek</label>
        <label className="check"><input type="checkbox" {...bind('vibrate')} /> Getar saat ada bahaya</label>
        <button type="button" className="btn btn--plain" onClick={onTestVoice}>Tes suara dan bip</button>

        <label className="field">
          Sensitivitas deteksi: {settings.boost.toFixed(1).replace('.', ',')}x
          <small>Di bawah 1: lebih banyak objek terdeteksi, tapi lebih sering salah. Di atas 1: lebih ketat. Ambang dasar tiap kelas dari conf_per_class.json.</small>
          <input type="range" min="0.6" max="1.4" step="0.1" {...range('boost')} />
        </label>

        <fieldset className="field">
          <legend>Sumber gambar</legend>
          <label className="check">
            <input type="radio" name="source" checked={settings.source === 'camera'} onChange={() => update({ source: 'camera' })} />
            Kamera HP atau laptop
          </label>
          <label className="check">
            <input type="radio" name="source" checked={settings.source === 'video'} onChange={() => update({ source: 'video' })} />
            Video contoh (untuk pameran)
          </label>
          <label className="check">
            <input type="radio" name="source" checked={settings.source === 'stream'} onChange={() => update({ source: 'stream' })} />
            Stream dari kacamata (ESP32-CAM)
          </label>
          {settings.source === 'stream' && (
            <input type="text" inputMode="url" aria-label="Alamat stream kacamata" value={settings.streamUrl}
                   onChange={(e) => update({ streamUrl: e.target.value })} />
          )}
          {running && <small>Perubahan sumber berlaku setelah navigasi dimulai ulang.</small>}
        </fieldset>

        <label className="field">
          Alamat server
          <small>Kosongkan bila sama dengan alamat halaman ini. Contoh: http://192.168.1.10:8000</small>
          <input type="text" inputMode="url" value={settings.serverUrl} onChange={(e) => update({ serverUrl: e.target.value })} />
        </label>

        <label className="check"><input type="checkbox" {...bind('preview')} /> Tampilkan pratinjau kamera</label>

        <button type="button" className="btn btn--main" onClick={onClose}>Selesai</button>
      </div>
    </dialog>
  );
}
