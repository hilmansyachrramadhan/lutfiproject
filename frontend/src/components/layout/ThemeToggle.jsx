export default function ThemeToggle({ theme, onToggle }) {
  return (
    <button type="button" className="pill" aria-pressed={theme === 'dark'} onClick={onToggle}>
      {theme === 'dark' ? 'Mode gelap' : 'Mode terang'}
    </button>
  );
}
