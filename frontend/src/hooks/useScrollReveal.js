import { useEffect, useState } from 'react';

export function useScrollReveal(ref, { threshold = 0 } = {}) {
  const [visible, setVisible] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
      || typeof IntersectionObserver === 'undefined'
  );
  useEffect(() => {
    if (visible || !ref.current) return;
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setVisible(true); obs.disconnect(); }
    }, { threshold });
    obs.observe(ref.current);
    return () => obs.disconnect();
  }, [ref, threshold, visible]);
  return visible;
}
