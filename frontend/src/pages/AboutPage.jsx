import { ABOUT_CONTENT } from '../data/siteContent.js';

export default function AboutPage() {
  return (
    <>
      <section>
        <h1 className="display">Tentang Pandu</h1>
      </section>
      <section className="card">
        <h2>Apa itu Pandu</h2>
        <p>{ABOUT_CONTENT.story}</p>
      </section>
      <section className="card">
        <h2>Komitmen aksesibilitas</h2>
        <p>{ABOUT_CONTENT.accessibilityCommitment}</p>
      </section>
      <section className="card">
        <h2>Kredit</h2>
        <p>{ABOUT_CONTENT.credits}</p>
      </section>
    </>
  );
}
