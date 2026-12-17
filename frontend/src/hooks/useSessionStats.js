import { useEffect, useRef, useState } from 'react';
import { computeSessionStats, formatDuration } from '../lib/sessionStats.js';

export function useSessionStats(log, running) {
  const startedAtRef = useRef(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (running) {
      if (startedAtRef.current == null) startedAtRef.current = Date.now();
      const tick = () => setElapsedSeconds(Math.floor((Date.now() - startedAtRef.current) / 1000));
      tick();
      const id = setInterval(tick, 1000);
      return () => clearInterval(id);
    }
    startedAtRef.current = null;
    setElapsedSeconds(0);
  }, [running]);

  const { totalDetections, hazardCount } = computeSessionStats(log, elapsedSeconds);
  return { totalDetections, hazardCount, elapsedLabel: formatDuration(elapsedSeconds) };
}
