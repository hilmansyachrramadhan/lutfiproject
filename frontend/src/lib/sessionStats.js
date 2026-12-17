export function computeSessionStats(log, elapsedSeconds) {
  return {
    totalDetections: log.length,
    hazardCount: log.filter((d) => d.level === 'danger').length,
    elapsedSeconds,
  };
}

export function formatDuration(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
