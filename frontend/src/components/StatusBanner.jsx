// Ikon berbeda bentuk untuk tiap level, jadi pesan tidak bergantung pada warna saja.
const ICONS = {
  idle: <><circle cx="6.5" cy="14" r="3.5" /><circle cx="17.5" cy="14" r="3.5" /><path d="M10 14h4M3 14l2-6M21 14l-2-6" /></>,
  clear: <path d="M4.5 12.5l5 5 10-11" />,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8v.01" /></>,
  warning: <><path d="M12 3.5l9.5 16.5h-19z" /><path d="M12 10v4.5M12 17.5v.01" /></>,
  danger: <><path d="M8.5 3h7L21 8.5v7L15.5 21h-7L3 15.5v-7z" /><path d="M8.5 8.5l7 7M15.5 8.5l-7 7" /></>,
  error: <><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.5v.01" /></>,
};

export default function StatusBanner({ level, text, voice }) {
  return (
    // Bila suara aplikasi aktif, pembaca layar dimatikan agar tidak berbicara dua kali.
    <section className={`banner banner--${level}`} aria-live={voice ? 'off' : 'polite'}>
      <svg className="banner__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
           strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {ICONS[level] ?? ICONS.idle}
      </svg>
      <div><span className="banner__label">Instruksi navigasi suara</span><p className="banner__text">{text}</p></div>
    </section>
  );
}
