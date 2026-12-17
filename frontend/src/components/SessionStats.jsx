export default function SessionStats({ totalDetections, hazardCount, elapsedLabel }) {
  return (
    <section className="card stats-card">
      <h2>Statistik sesi</h2>
      <div className="stats-card__grid">
        <div><strong>{elapsedLabel}</strong><span>Durasi sesi</span></div>
        <div><strong>{totalDetections}</strong><span>Peringatan diucapkan</span></div>
        <div><strong>{hazardCount}</strong><span>Peringatan bahaya</span></div>
      </div>
    </section>
  );
}
