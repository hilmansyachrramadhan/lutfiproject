import { describe, expect, it } from 'vitest';
import { createSessionId, detectEndpoint, httpBase, wsBase } from './detectApi.js';

describe('detectApi helpers', () => {
  it('normalizes trailing slashes from serverUrl', () => {
    expect(httpBase('https://pandu-be.vercel.app///')).toBe('https://pandu-be.vercel.app');
    expect(httpBase('   ')).toBe('');
  });

  it('builds /api/detect endpoint with boost and rate query params', () => {
    expect(detectEndpoint('', { boost: 1.2, rate: 0.85 })).toBe('/api/detect?boost=1.20&rate=0.85');
    expect(detectEndpoint('https://pandu-be.vercel.app/', { boost: 1, rate: 1 })).toBe(
      'https://pandu-be.vercel.app/api/detect?boost=1.00&rate=1.00',
    );
  });

  it('converts http/https serverUrl to ws/wss for stream mode', () => {
    expect(wsBase('https://pandu-be.vercel.app/')).toBe('wss://pandu-be.vercel.app');
    expect(wsBase('http://localhost:8000')).toBe('ws://localhost:8000');
  });

  it('generates non-empty unique session ids', () => {
    const a = createSessionId();
    const b = createSessionId();
    expect(a.length).toBeGreaterThan(4);
    expect(a).not.toBe(b);
  });
});
