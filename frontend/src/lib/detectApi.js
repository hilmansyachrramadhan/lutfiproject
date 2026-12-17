export function httpBase(serverUrl = '') {
  return String(serverUrl || '').trim().replace(/\/+$/, '');
}

export function detectEndpoint(serverUrl = '', { boost = 1, rate = 1 } = {}) {
  const base = httpBase(serverUrl);
  const params = new URLSearchParams({
    boost: Number(boost).toFixed(2),
    rate: Number(rate).toFixed(2),
  });
  return `${base}/api/detect?${params.toString()}`;
}

export function wsBase(serverUrl = '') {
  const s = httpBase(serverUrl);
  if (s) return s.replace(/^http/, 'ws');
  return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`;
}

export function createSessionId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
