import { useCallback, useState } from 'react';

const KEY = 'pandu.settings.v4';

export const DEFAULTS = {
  voice: true,
  engine: 'auto', // 'auto' | 'browser' | 'server'
  beep: true,
  vibrate: true,
  rate: 0.85,
  volume: 1,
  boost: 1.0, // pengali ambang per kelas: < 1 lebih banyak objek, > 1 lebih ketat
  scenario: 'demo',
  facing: 'environment',
  source: 'video', // 'camera' = kamera HP/laptop, 'stream' = stream kacamata
  streamUrl: 'http://192.168.4.1:81/stream',
  serverUrl: import.meta.env.VITE_SERVER_URL || '',
  preview: true,
};

export function useSettings(forcedSource) {
  const [settings, setSettings] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
      return {
        ...DEFAULTS,
        ...saved,
        serverUrl: saved.serverUrl || DEFAULTS.serverUrl,
        ...(forcedSource ? { source: forcedSource } : {}),
      };
    } catch {
      return { ...DEFAULTS, ...(forcedSource ? { source: forcedSource } : {}) };
    }
  });

  const update = useCallback((patch) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* abaikan */ }
      return next;
    });
  }, []);

  return [settings, update];
}
