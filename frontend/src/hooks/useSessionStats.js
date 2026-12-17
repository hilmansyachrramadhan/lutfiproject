import { useEffect, useRef, useState } from 'react';
import { computeSessionStats, formatDuration } from '../lib/sessionStats.js';

export function useSessionStats(log, running, sessionId) {
  const startedAtRef = useRef(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Keyed on both `running` and `sessionId`: a session can restart while `running`
  // never goes false (e.g. "Balik kamera" or switching the scenario calls det.start()
  // again without an intervening det.stop()), and sessionId is what catches that.
  useEffect(() => {
    if (!running) { startedAtRef.current = null; setElapsedSeconds(0); return; }
    startedAtRef.current = Date.now();
    setElapsedSeconds(0);
    const tick = () => setElapsedSeconds(Math.floor((Date.now() - startedAtRef.current) / 1000));
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [running, sessionId]);

  const { totalDetections, hazardCount } = computeSessionStats(log, elapsedSeconds);
  return { totalDetections, hazardCount, elapsedLabel: formatDuration(elapsedSeconds) };
}
