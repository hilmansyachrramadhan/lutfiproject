import { describe, it, expect } from 'vitest';
import { computeSessionStats, formatDuration } from './sessionStats.js';

describe('computeSessionStats', () => {
  it('counts total detections and hazard-level ones separately', () => {
    const log = [{ level: 'info' }, { level: 'danger' }, { level: 'warning' }, { level: 'danger' }];
    expect(computeSessionStats(log, 90)).toEqual({ totalDetections: 4, hazardCount: 2, elapsedSeconds: 90 });
  });
  it('returns zeros for an empty log', () => {
    expect(computeSessionStats([], 0)).toEqual({ totalDetections: 0, hazardCount: 0, elapsedSeconds: 0 });
  });
});

describe('formatDuration', () => {
  it('formats seconds as mm:ss', () => {
    expect(formatDuration(0)).toBe('00:00');
    expect(formatDuration(65)).toBe('01:05');
    expect(formatDuration(3600)).toBe('60:00');
  });
});
