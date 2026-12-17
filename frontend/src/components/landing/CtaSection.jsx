import { useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { useScrollReveal } from '../../hooks/useScrollReveal.js';
import { CTA_LINK } from '../../data/siteContent.js';

export default function CtaSection() {
  const ref = useRef(null);
  const visible = useScrollReveal(ref);
  return (
    <section ref={ref} className={`cta-section reveal ${visible ? 'reveal--visible' : ''}`}>
      <h2>Siap mencoba Pandu?</h2>
      <p>Buka alat secara langsung dengan kamera perangkat Anda, atau tonton video contoh.</p>
      <NavLink to={CTA_LINK.to} className="btn btn--main">{CTA_LINK.label}</NavLink>
    </section>
  );
}
