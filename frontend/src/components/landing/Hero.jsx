import { NavLink } from 'react-router-dom';

export default function Hero() {
  return (
    <section className="hero">
      <h1 className="display">Pandu</h1>
      <p className="hero__tagline">Navigasi asistif berbasis computer vision untuk pengguna low vision.</p>
      <p className="hero__intro">Tonton hasil uji lapangan, atau coba deteksi rintangan langsung dari kamera perangkat Anda. Pandu membantu, tetapi tidak menggantikan tongkat atau pendamping.</p>
      <div className="hero__cta">
        <NavLink to="/aplikasi" className="btn btn--main">Coba Sekarang</NavLink>
        <NavLink to="/cara-kerja" className="btn">Lihat Cara Kerja</NavLink>
      </div>
    </section>
  );
}
