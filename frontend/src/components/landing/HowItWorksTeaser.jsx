import { useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { useScrollReveal } from '../../hooks/useScrollReveal.js';
import { HOW_IT_WORKS_STEPS } from '../../data/siteContent.js';
import Icon from '../icons.jsx';

export default function HowItWorksTeaser() {
  const ref = useRef(null);
  const visible = useScrollReveal(ref);
  return (
    <section ref={ref} className={`reveal ${visible ? 'reveal--visible' : ''}`}>
      <h2>Cara kerja, singkat</h2>
      <ol className="steps">
        {HOW_IT_WORKS_STEPS.slice(0, 3).map(({ title, desc, icon }, i) => (
          <li key={title}>
            <Icon name={icon} className="step-icon" />
            <strong>{i + 1}. {title}</strong>
            <span>{desc}</span>
          </li>
        ))}
      </ol>
      <NavLink to="/cara-kerja">Lihat selengkapnya</NavLink>
    </section>
  );
}
