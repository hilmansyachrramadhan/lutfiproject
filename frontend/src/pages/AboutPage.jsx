import { ABOUT_CONTENT } from '../data/siteContent.js';
import Icon from '../components/icons.jsx';

export default function AboutPage() {
  return (
    <>
      <section>
        <h1 className="display">Tentang NavX</h1>
      </section>
      <section className="card">
        <h2><Icon name="compass" className="card-icon card-icon--inline" />Apa itu NavX</h2>
        <p>{ABOUT_CONTENT.story}</p>
      </section>
      <section className="card">
        <h2><Icon name="shield" className="card-icon card-icon--inline" />Komitmen aksesibilitas</h2>
        <p>{ABOUT_CONTENT.accessibilityCommitment}</p>
      </section>
      <section className="card">
        <h2><Icon name="sparkle" className="card-icon card-icon--inline" />Kredit</h2>
        <p>{ABOUT_CONTENT.credits}</p>
      </section>
    </>
  );
}
