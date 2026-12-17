// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useScrollReveal } from './useScrollReveal.js';

describe('useScrollReveal', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('observes with threshold 0 by default so tall sections can still become visible', () => {
    let observedOptions;
    class FakeObserver {
      constructor(_callback, options) {
        observedOptions = options;
      }
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal('IntersectionObserver', FakeObserver);

    const ref = { current: document.createElement('div') };
    renderHook(() => useScrollReveal(ref));

    expect(observedOptions.threshold).toBe(0);
  });

  it('is visible immediately when IntersectionObserver is unsupported', () => {
    vi.stubGlobal('IntersectionObserver', undefined);

    const ref = { current: document.createElement('div') };
    const { result } = renderHook(() => useScrollReveal(ref));

    expect(result.current).toBe(true);
  });
});
