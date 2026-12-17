const ICONS = {
  light: <><circle cx="12" cy="12" r="4" /><path d="M12 3v1.5M12 19.5V21M4.6 4.6l1 1M18.4 18.4l1 1M3 12h1.5M19.5 12H21M4.6 19.4l1-1M18.4 5.6l1-1" /></>,
  dark: <path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z" />,
};

export default function ThemeToggle({ theme, onToggle }) {
  const isDark = theme === 'dark';
  return (
    <button
      type="button"
      className="theme-toggle"
      role="switch"
      aria-checked={isDark}
      aria-label="Mode gelap"
      onClick={onToggle}
    >
      <span className="theme-toggle__track">
        <span className="theme-toggle__thumb">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
               strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {isDark ? ICONS.dark : ICONS.light}
          </svg>
        </span>
      </span>
    </button>
  );
}
