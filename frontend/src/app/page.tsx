import type { Metadata } from 'next';
import { Nav } from '@/components/landing/Nav';
import { Hero } from '@/components/landing/Hero';
import { AboutSection } from '@/components/landing/AboutSection';
import { HowItWorks } from '@/components/landing/HowItWorks';
import { FeatureGrid } from '@/components/landing/FeatureGrid';
import { FAQ } from '@/components/landing/FAQ';
import { CTABand } from '@/components/landing/CTABand';
import { Footer } from '@/components/landing/Footer';

export const metadata: Metadata = {
  title: 'RMS — Precision Equipment Rental Management System',
  description:
    'Pricelists, security deposit holds, barcode pickup handovers, late fee rules, and invoice settlement in one unified system.',
};

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-paper text-ink font-body selection:bg-violet selection:text-paper">
      <Nav />
      <main>
        <Hero />
        <AboutSection />
        <HowItWorks />
        <FeatureGrid />
        <FAQ />
        <CTABand />
      </main>
      <Footer />
    </div>
  );
}
