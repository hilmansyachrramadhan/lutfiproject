// Tampilan atas jalur di depan pengguna: 3 lajur (kiri/depan/kanan), dekat = bawah.
const ZONES = [['kiri', 'Kiri'], ['depan', 'Depan'], ['kanan', 'Kanan']];
const TICKS = [1, 3, 5];
const MAX_M = 5;
const FALLBACK_M = { danger: 1, warning: 2.4, info: 4.2 }; // bila jarak tidak diketahui
const yOf = (m) => 12 + (Math.min(m, MAX_M) / MAX_M) * 78;
const fmt = (d) => (d.near ? ' dekat' : d.distance == null ? '' : ` ${d.distance.toFixed(1).replace('.', ',')} m`);

function place(items) {
  let prev = -99;
  return items
    .map((d) => ({ ...d, y: yOf(d.distance ?? FALLBACK_M[d.level]) }))
    .sort((a, b) => a.y - b.y)
    .map((d) => {
      const y = Math.min(Math.max(d.y, prev + 17), 88);
      prev = y;
      return { ...d, y };
    });
}

export default function ZoneRadar({ zones, detections }) {
  return (
    <section className="radar" aria-hidden="true">
      <div className="radar__scale">
        {TICKS.map((m) => <span key={m} style={{ bottom: `${yOf(m)}%` }}>{m} m</span>)}
      </div>
      {ZONES.map(([key, label]) => {
        const level = zones?.[key]?.level ?? 'clear';
        const items = place(detections.filter((d) => d.zone === key).slice(0, 3));
        return (
          <div key={key} className={`lane lane--${level}`}>
            <h3 className="lane__name">{label}</h3>
            {TICKS.map((m) => <i key={m} className="lane__tick" style={{ bottom: `${yOf(m)}%` }} />)}
            {items.map((d, i) => (
              <span key={i} className={`chip chip--${d.level}`} style={{ bottom: `${d.y}%` }}>
                {d.label}{fmt(d)}
              </span>
            ))}
            {key === 'depan' && <span className="lane__you">▲ Anda</span>}
          </div>
        );
      })}
    </section>
  );
}
