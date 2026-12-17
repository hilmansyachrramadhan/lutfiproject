import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useTheme } from '../../hooks/useTheme.js';
import { NAV_LINKS, CTA_LINK } from '../../data/siteContent.js';
import ThemeToggle from './ThemeToggle.jsx';
import navxLogo from '../../assets/navx-logo.png';

export default function Navbar() {
  const [theme, toggleTheme] = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <header className="navbar">
      <NavLink to="/" className="navbar__brand" onClick={() => setOpen(false)}>
        <img src={navxLogo} alt="NavX" className="brand-logo" />
      </NavLink>

      <button type="button" className="navbar__burger" aria-expanded={open} aria-controls="nav-links"
              onClick={() => setOpen((o) => !o)}>
        Menu
      </button>

      <nav id="nav-links" aria-label="Navigasi utama" className={`nav-links ${open ? 'nav-links--open' : ''}`}>
        {NAV_LINKS.map(({ to, label }) => (
          <NavLink key={to} to={to} onClick={() => setOpen(false)}
                   className={({ isActive }) => `nav-link ${isActive ? 'nav-link--active' : ''}`}>
            {label}
          </NavLink>
        ))}
        <NavLink to={CTA_LINK.to} className="btn btn--main nav-cta" onClick={() => setOpen(false)}>
          {CTA_LINK.label}
        </NavLink>
        <ThemeToggle theme={theme} onToggle={toggleTheme} />
      </nav>
    </header>
  );
}
