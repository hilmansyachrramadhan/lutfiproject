import Icon from '../icons.jsx';

const BADGES = [
  { icon: 'speaker', label: 'Suara Bahasa Indonesia' },
  { icon: 'target', label: 'Deteksi jarak real-time' },
  { icon: 'shield', label: 'Getar untuk bahaya' },
];

export default function Hero() {
  return (
    <section className="hero">
      <div className="hero__decor" aria-hidden="true" />
      <h1 className="hero__heading">Navigasi asistif berbasis computer vision untuk pengguna low vision.</h1>
      <p className="hero__intro">Tonton hasil uji lapangan, atau coba deteksi rintangan langsung dari kamera perangkat Anda. Alat ini membantu, tetapi tidak menggantikan tongkat atau pendamping.</p>
      <ul className="hero__badges">
        {BADGES.map(({ icon, label }) => (
          <li key={label}><Icon name={icon} />{label}</li>
        ))}
      </ul>
    </section>
  );
}
