import { describe, it, expect } from 'vitest';
import { resolveInitialTheme } from './theme.js';

describe('resolveInitialTheme', () => {
  it('uses the stored value when it is a valid theme', () => {
    expect(resolveInitialTheme('dark', false)).toBe('dark');
    expect(resolveInitialTheme('light', true)).toBe('light');
  });
  it('falls back to the system preference when nothing is stored', () => {
    expect(resolveInitialTheme(null, true)).toBe('dark');
    expect(resolveInitialTheme(null, false)).toBe('light');
  });
  it('falls back to the system preference when the stored value is invalid', () => {
    expect(resolveInitialTheme('neon', true)).toBe('dark');
  });
});
