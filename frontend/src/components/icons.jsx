// Ikon dekoratif berbagi gaya stroke yang sama dengan StatusBanner (bentuk beda per konsep, bukan emoji).
const PATHS = {
  camera: <><path d="M4 8.5h3l1.5-2h7L17 8.5h3a1 1 0 011 1V18a1 1 0 01-1 1H4a1 1 0 01-1-1V9.5a1 1 0 011-1z" /><circle cx="12" cy="13" r="3.2" /></>,
  target: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></>,
  priority: <><path d="M12 3.5l9.5 16.5h-19z" /><path d="M12 10v4.5M12 17.5v.01" /></>,
  speaker: <><path d="M4 9.5h3.5L13 5.5v13L7.5 14.5H4z" /><path d="M16.5 9a5 5 0 010 6M19.3 6.8a9 9 0 010 10.4" /></>,
  layers: <><path d="M12 3l9 5-9 5-9-5z" /><path d="M3 14l9 5 9-5" /></>,
  tag: <><path d="M3 11.5V5a1 1 0 011-1h6.5a1 1 0 01.7.3l9 9a1 1 0 010 1.4l-6.5 6.5a1 1 0 01-1.4 0l-9-9a1 1 0 01-.3-.7z" /><circle cx="7.5" cy="7.5" r="1.3" /></>,
  images: <><rect x="3" y="6" width="13" height="13" rx="2" /><path d="M8 9l8 8M3 15l4-4a2 2 0 012.8 0L16 17" /><path d="M9 3h9a2 2 0 012 2v9" /></>,
  monitor: <><rect x="3" y="4.5" width="18" height="12" rx="2" /><path d="M8 20h8M12 16.5V20" /></>,
  compass: <><circle cx="12" cy="12" r="9" /><path d="M15 9l-2 6-6 2 2-6z" /></>,
  shield: <><path d="M12 3l7 3v5.5c0 4.6-3 7.8-7 9-4-1.2-7-4.4-7-9V6z" /><path d="M9 12l2 2 4-4" /></>,
  sparkle: <><path d="M12 3v4M12 17v4M3 12h4M17 12h4" /><path d="M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18" /></>,
};

export default function Icon({ name, className = 'icon' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor"
         strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name] ?? PATHS.sparkle}
    </svg>
  );
}
