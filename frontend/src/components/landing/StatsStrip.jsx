import { useRef } from 'react';
import { useScrollReveal } from '../../hooks/useScrollReveal.js';
import { STATS } from '../../data/siteContent.js';

export default function StatsStrip() {
  const ref = useRef(null);
  const visible = useScrollReveal(ref);
  return (
    <section ref={ref} className={`stats-strip reveal ${visible ? 'reveal--visible' : ''}`}>
      {STATS.map(({ value, label }) => (
        <div key={label} className="stats-strip__item">
          <strong>{value}</strong>
          <span>{label}</span>
        </div>
      ))}
    </section>
  );
}
