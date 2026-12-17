import { useCallback, useEffect, useState } from 'react';
import { resolveInitialTheme } from '../lib/theme.js';

const KEY = 'pandu.theme.v1';

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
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
