import Hero from '../components/landing/Hero.jsx';
import StatsStrip from '../components/landing/StatsStrip.jsx';
import HowItWorksTeaser from '../components/landing/HowItWorksTeaser.jsx';
import FeatureGrid from '../components/landing/FeatureGrid.jsx';
import CtaSection from '../components/landing/CtaSection.jsx';

export default function HomePage() {
  return (
    <>
      <Hero />
      <StatsStrip />
      <HowItWorksTeaser />
      <FeatureGrid />
      <CtaSection />
    </>
  );
}
