import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { site } from '@/content/site';
import { useAnalytics } from '@/hooks/useAnalytics';
import { useBodyMotion } from '@/hooks/useBodyMotion';
import { Cursor } from '@/components/chrome/Cursor';
import { ErrorBoundary } from '@/components/chrome/ErrorBoundary';
import { Preloader } from '@/components/chrome/Preloader';
import { SiteNavigation } from '@/components/chrome/SiteNavigation';
import { Hero } from '@/components/hero/Hero';
import { AboutSection } from '@/components/sections/AboutSection';
import { CatalogSection } from '@/components/sections/CatalogSection';
import { ClosingSection } from '@/components/sections/ClosingSection';
import { EnquirySection } from '@/components/sections/EnquirySection';
import { FAQSection } from '@/components/sections/FAQSection';
import { ProcessSection } from '@/components/sections/ProcessSection';
import { ProductMarquee } from '@/components/sections/ProductMarquee';
import { SiteFooter } from '@/components/sections/SiteFooter';
import { WhySection } from '@/components/sections/WhySection';
import { AccessibilityPage, LegalInfoPage, PrivacyPolicyPage, TradeTermsPage } from '@/pages/LegalPages';
import { ForbiddenPage, MaintenancePage, NotFoundPage, OfflineBanner, ServerErrorPage } from '@/pages/StatusPages';

function HomePage() {
  useBodyMotion(true);

  return (
    <>
      <div className="scroll-progress" aria-hidden="true">
        <span />
      </div>
      <Preloader />
      <main id="main-content">
        <ErrorBoundary scope="section" sectionName="Hero">
          <Hero />
        </ErrorBoundary>
        <ErrorBoundary scope="section" sectionName="About MIE">
          <AboutSection />
        </ErrorBoundary>
        <ProductMarquee />
        <ErrorBoundary scope="section" sectionName="Product Catalog">
          <CatalogSection />
        </ErrorBoundary>
        <ErrorBoundary scope="section" sectionName="Enquiry Process">
          <ProcessSection />
        </ErrorBoundary>
        <ErrorBoundary scope="section" sectionName="Why MIE">
          <WhySection />
        </ErrorBoundary>
        <ErrorBoundary scope="section" sectionName="FAQ">
          <FAQSection />
        </ErrorBoundary>
        <ErrorBoundary scope="section" sectionName="Enquiry Form">
          <EnquirySection />
        </ErrorBoundary>
        <ClosingSection />
      </main>
    </>
  );
}

export function App() {
  const location = useLocation();
  const { trackPageView } = useAnalytics();
  const maintenanceMode = import.meta.env.VITE_MAINTENANCE_MODE === 'true';

  useEffect(() => {
    trackPageView(location.pathname);
    if (location.hash) {
      window.setTimeout(() => {
        window.dispatchEvent(new CustomEvent('mie-scroll-to', { detail: { selector: location.hash } }));
      }, 60);
    } else {
      window.scrollTo(0, 0);
    }
  }, [location.pathname, location.hash, trackPageView]);

  if (maintenanceMode && location.pathname !== '/legal' && location.pathname !== '/privacy-policy') {
    return (
      <ErrorBoundary>
        <OfflineBanner />
        <SiteNavigation />
        <MaintenancePage />
        <SiteFooter />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <a className="skip-link" href="#main-content">
        {site.ui.skipToContent}
      </a>
      <OfflineBanner />
      <SiteNavigation />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/index.html" element={<HomePage />} />
        <Route path="/legal" element={<LegalInfoPage />} />
        <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
        <Route path="/terms" element={<TradeTermsPage />} />
        <Route path="/trade-terms" element={<TradeTermsPage />} />
        <Route path="/accessibility" element={<AccessibilityPage />} />
        <Route path="/forbidden" element={<ForbiddenPage />} />
        <Route path="/500" element={<ServerErrorPage />} />
        <Route path="/maintenance" element={<MaintenancePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <SiteFooter />
      <Cursor />
    </ErrorBoundary>
  );
}
