import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { getPublicLegalFields, LEGAL_LAST_UPDATED } from '@/content/legal';
import { site } from '@/content/site';

gsap.registerPlugin(ScrollTrigger);

export function SiteFooter() {
  const footerRef = useRef<HTMLElement>(null);
  const verifiedLegal = getPublicLegalFields().filter((f) => f.category === 'registration' || f.category === 'tax_trade');

  useLayoutEffect(() => {
    const section = footerRef.current;
    const wordmark = section?.querySelector<HTMLElement>('.footer-wordmark');
    const fill = section?.querySelector<HTMLElement>('.footer-wordmark span');
    const topCard = section?.querySelector<HTMLElement>('.footer-top');
    if (!section || !wordmark || !fill || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (fill) gsap.set(fill, { clipPath: 'inset(0 0% 0 0)' });
      return;
    }
    const context = gsap.context(() => {
      gsap.fromTo(
        fill,
        { clipPath: 'inset(0 100% 0 0)' },
        {
          clipPath: 'inset(0 0% 0 0)',
          ease: 'none',
          scrollTrigger: {
            trigger: wordmark,
            start: 'top 95%',
            end: 'bottom 88%',
            scrub: 1.25,
          },
        },
      );
      gsap.fromTo(
        wordmark,
        { scale: 0.94, y: 24 },
        {
          scale: 1,
          y: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: wordmark,
            start: 'top 96%',
            end: 'bottom 90%',
            scrub: 1.25,
          },
        },
      );
      if (topCard) {
        gsap.fromTo(
          topCard,
          { y: 24, opacity: 0.65 },
          {
            y: 0,
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top 96%',
              end: 'top 45%',
              scrub: 1.15,
            },
          },
        );
      }
    }, section);
    return () => context.revert();
  }, []);

  return (
    <footer ref={footerRef} className="site-footer">
      <div className="footer-top">
        <a className="footer-brand" href="#top">
          <img src="/logo-mie-transparent.webp" width={52} height={52} loading="lazy" decoding="async" alt="" />
          <span className="brand-text">
            <span className="brand-name">{site.brandLead}</span>
            <span className="brand-caption">{site.brandTrail}</span>
          </span>
          <span className="sr-only"> back to top</span>
        </a>
        <nav className="footer-nav" aria-label="Footer navigation">
          {site.nav.map((item) => (
            <a key={item.href} href={item.href}>
              {item.label}
            </a>
          ))}
        </nav>
        <div className="footer-contact">
          <a href={`mailto:${site.contact.email}`}>{site.contact.email}</a>
          <a href={site.contact.whatsapp} target="_blank" rel="noopener noreferrer">
            {site.contact.phone}
          </a>
          <span>{site.footer.location}</span>
        </div>
      </div>

      <div className="footer-compliance">
        <div className="footer-legal-facts">
          {verifiedLegal.map((field) => (
            <span key={field.id}>{field.value}</span>
          ))}
          <span>No tracking cookies are used on this site.</span>
        </div>
        <nav className="footer-legal-links" aria-label="Legal and compliance links">
          <Link to="/legal">Company info</Link>
          <Link to="/privacy-policy">Privacy policy</Link>
          <Link to="/trade-terms">Terms &amp; trade disclaimer</Link>
          <Link to="/accessibility">Accessibility</Link>
          <a href={`mailto:${site.contact.email}?subject=${encodeURIComponent('Report a problem')}`}>Report a problem</a>
        </nav>
      </div>

      <div className="footer-wordmark" aria-label={site.shortName}>
        {site.shortName}
        <span aria-hidden="true">{site.shortName}</span>
      </div>
      <div className="footer-bottom">
        <span>
          {site.footer.legal} · Policies updated {LEGAL_LAST_UPDATED}
        </span>
        <div className="footer-social" aria-label={site.ui.socialLinks}>
          {site.footer.links.map((link) => (
            <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">
              {link.label} ↗
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}
