import CtaSection from '../components/landing/CtaSection.jsx';
import { PIPELINE_STAGES, CONTEXT_EXPLANATION } from '../data/siteContent.js';

export default function HowItWorksPage() {
  return (
    <>
      <section>
        <h1 className="display">Cara Kerja Pandu</h1>
        <p className="hero__intro">Dari gambar yang diambil kamera sampai kalimat yang diucapkan ke pengguna, berikut tahap yang dilalui tiap frame.</p>
        <ol className="steps steps--detailed">
          {PIPELINE_STAGES.map(({ title, detail }, i) => (
            <li key={title}>
              <strong>{i + 1}. {title}</strong>
              <span>{detail}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="card">
        <h2>{CONTEXT_EXPLANATION.title}</h2>
        <p>{CONTEXT_EXPLANATION.desc}</p>
      </section>

      <CtaSection />
    </>
  );
}
