import { useRef } from 'react';
import { useScrollReveal } from '../../hooks/useScrollReveal.js';
import { STATS } from '../../data/siteContent.js';
import Icon from '../icons.jsx';

export default function StatsStrip() {
  const ref = useRef(null);
  const visible = useScrollReveal(ref);
  return (
    <section ref={ref} className={`stats-strip reveal ${visible ? 'reveal--visible' : ''}`}>
      {STATS.map(({ value, label, icon }) => (
        <div key={label} className="stats-strip__item">
          <Icon name={icon} className="stats-strip__icon" />
          <strong>{value}</strong>
          <span>{label}</span>
        </div>
      ))}
    </section>
  );
}
