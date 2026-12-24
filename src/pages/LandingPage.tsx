import type { AppView } from '../types/studio';
import { HeroSection } from '../components/landing/HeroSection';
import { CapabilitiesSection } from '../components/landing/CapabilitiesSection';
import { HowItWorksSection } from '../components/guide/HowItWorksSection';
import { BeautyPromoSection } from '../components/beauty/BeautyPromoSection';
import { CtaSection } from '../components/landing/CtaSection';
import { ClickSparks } from '../components/effects/ClickSparks';
import { GoldFabricWaves } from '../components/effects/GoldFabricWaves';

interface LandingPageProps {
  onNavigate: (view: AppView) => void;
}

export function LandingPage({ onNavigate }: LandingPageProps) {
  return (
    <>
      <ClickSparks />
      <HeroSection onNavigate={onNavigate} />
      <GoldFabricWaves variant="hero-to-halls" />
      <CapabilitiesSection />
      <GoldFabricWaves variant="halls-to-cta" />
      <HowItWorksSection onNavigate={onNavigate} />
      <GoldFabricWaves variant="halls-to-cta" />
      <BeautyPromoSection />
      <GoldFabricWaves variant="hero-to-halls" />
      <CtaSection onNavigate={onNavigate} />
    </>
  );
}
