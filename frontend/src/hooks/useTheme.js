import { useCallback, useEffect, useState } from 'react';
import { resolveInitialTheme } from '../lib/theme.js';

const KEY = 'pandu.theme.v1';
const THEME_COLOR = { light: '#F8FAFC', dark: '#0B1220' };

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEME_COLOR[theme]);
}

export function useTheme() {
  const [theme, setTheme] = useState(() => {
    let stored = null;
    try { stored = localStorage.getItem(KEY); } catch { /* abaikan */ }
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    return resolveInitialTheme(stored, prefersDark);
  });

  useEffect(() => { applyTheme(theme); }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(KEY, next); } catch { /* abaikan */ }
      return next;
    });
  }, []);

  return [theme, toggleTheme];
}
