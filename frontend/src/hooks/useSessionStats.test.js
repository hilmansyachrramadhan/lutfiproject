// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useSessionStats } from './useSessionStats.js';

describe('useSessionStats', () => {
  afterEach(() => { vi.useRealTimers(); });

  it('resets elapsed time when sessionId changes even while running never goes false', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(
      ({ log, running, sessionId }) => useSessionStats(log, running, sessionId),
      { initialProps: { log: [], running: true, sessionId: 0 } }
    );
    act(() => { vi.advanceTimersByTime(5000); });
    expect(result.current.elapsedLabel).toBe('00:05');

    // Mirrors "Balik kamera" / scenario switch: begin() runs again, sessionId bumps,
    // but `running` stays true the whole time (det.start is called without an
    // intervening det.stop), so a reset keyed only on `running` would miss this.
    rerender({ log: [], running: true, sessionId: 1 });
    expect(result.current.elapsedLabel).toBe('00:00');
  });
});
