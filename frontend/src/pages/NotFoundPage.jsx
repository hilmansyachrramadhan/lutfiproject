import { NavLink } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <section>
      <h1 className="display">Halaman tidak ditemukan</h1>
      <p className="hero__intro">Alamat yang Anda tuju tidak ada. Kembali ke beranda atau langsung coba alatnya.</p>
      <div className="hero__cta">
        <NavLink to="/" className="btn">Ke Beranda</NavLink>
        <NavLink to="/aplikasi" className="btn btn--main">Coba Sekarang</NavLink>
      </div>
    </section>
  );
}
