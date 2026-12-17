import { useRef } from 'react';
import { useScrollReveal } from '../../hooks/useScrollReveal.js';
import { FEATURES } from '../../data/siteContent.js';

export default function FeatureGrid() {
  const ref = useRef(null);
  const visible = useScrollReveal(ref);
  return (
    <section ref={ref} className={`reveal ${visible ? 'reveal--visible' : ''}`}>
      <h2>Fitur unggulan</h2>
      <div className="features-grid">
        {FEATURES.map(({ title, desc }) => (
          <article key={title} className="card">
            <h3>{title}</h3>
            <p>{desc}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
