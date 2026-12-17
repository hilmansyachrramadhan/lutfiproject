import { NavLink } from 'react-router-dom';
import { NAV_LINKS } from '../../data/siteContent.js';

export default function Footer() {
  return (
    <footer className="footer">
      <nav aria-label="Navigasi footer" className="footer__links">
        {NAV_LINKS.map(({ to, label }) => (
          <NavLink key={to} to={to}>{label}</NavLink>
        ))}
      </nav>
      <p>Pandu — proyek navigasi asistif berbasis computer vision.</p>
      <p>Dibangun dengan huruf Atkinson Hyperlegible dan kontras tinggi untuk pengguna low vision.</p>
    </footer>
  );
}
