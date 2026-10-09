import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { getApiBaseUrl } from '@/api/client';
import { submitEnquiry } from '@/api/enquiries';
import { motion } from '@/animation/motion';
import { getProducts, getStaticProducts } from '@/content/products';
import { site } from '@/content/site';
import { useAnalytics } from '@/hooks/useAnalytics';
import { EnquiryPayloadSchema, stripUnsafeMarkup } from '@/schemas/enquiry';
import type { Product } from '@/schemas/product';

gsap.registerPlugin(ScrollTrigger);

const MODAL_COOLDOWN_MS = 30000;
const MODAL_MIN_FILL_MS = 700;

function splitCompanyAndCountry(raw: string): { company: string; country: string } {
  const cleaned = stripUnsafeMarkup(raw);
  if (!cleaned) return { company: '', country: '' };
  const parts = cleaned.split(/\s*(?:,|\/|-|–|\|)\s*/).filter(Boolean);
  if (parts.length >= 2) {
    const country = parts.pop() ?? '';
    return { company: parts.join(' '), country };
  }
  return { company: cleaned, country: 'Destination TBD' };
}

export function CatalogSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const modalOpenedAtRef = useRef<number>(0);
  const modalLastSentAtRef = useRef<number>(0);

  const [products, setProducts] = useState<Product[]>(() => getStaticProducts());
  const [loading, setLoading] = useState(false);
  const [loadNotice, setLoadNotice] = useState('');
  const [selected, setSelected] = useState<Product | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');
  const [modalSuccess, setModalSuccess] = useState('');
  const [modalLinks, setModalLinks] = useState<{ mailtoUrl: string; whatsappUrl: string } | null>(null);
  const { trackEvent } = useAnalytics();

  const refreshCatalog = useCallback(async () => {
    setLoading(true);
    setLoadNotice('');
    const result = await getProducts();
    setProducts(result.products);
    if (!result.ok) setLoadNotice(result.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!getApiBaseUrl()) return;
    let active = true;
    void getProducts().then((result) => {
      if (!active) return;
      setProducts(result.products);
      if (!result.ok) setLoadNotice(result.error);
    });
    return () => {
      active = false;
    };
  }, []);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const rail = section?.querySelector('.catalog-rail');
    const stage = stageRef.current;
    const viewport = section?.querySelector<HTMLElement>('.catalog-viewport');
    const track = trackRef.current;
    if (!section || !rail || !stage || !viewport || !track) return;

    const media = gsap.matchMedia();
    media.add('(min-width: 781px) and (prefers-reduced-motion: no-preference)', () => {
      const context = gsap.context(() => {
        gsap.to(track, {
          x: () => Math.min(0, viewport.clientWidth - track.scrollWidth),
          ease: 'none',
          scrollTrigger: {
            trigger: rail,
            start: 'top top',
            end: () => `+=${Math.max(720, track.scrollWidth - viewport.clientWidth)}`,
            pin: stage,
            scrub: motion.scroll.catalogScrub,
            invalidateOnRefresh: true,
            anticipatePin: 1,
            refreshPriority: 2,
          },
        });
      }, section);
      return () => context.revert();
    });
    const refreshId = window.setTimeout(() => ScrollTrigger.refresh(), motion.duration.refreshDelayMs);
    return () => {
      window.clearTimeout(refreshId);
      media.revert();
    };
  }, [products]);

  useEffect(() => {
    const dialog = dialogRef.current;
    const isOpen = Boolean(selected);
    document.body.classList.toggle('modal-open', isOpen);
    window.dispatchEvent(new CustomEvent('mie-modal-state', { detail: { open: isOpen } }));
    if (!dialog) return;
    if (selected && !dialog.open) {
      modalOpenedAtRef.current = Date.now();
      setModalError('');
      setModalSuccess('');
      setModalLinks(null);
      dialog.showModal();
    }
    if (!selected && dialog.open) dialog.close();
    return () => {
      document.body.classList.remove('modal-open');
      window.dispatchEvent(new CustomEvent('mie-modal-state', { detail: { open: false } }));
    };
  }, [selected]);

  const enquireFor = (product: Product) => {
    window.dispatchEvent(new CustomEvent('mie-product-select', { detail: { name: product.name } }));
    setSelected(null);
    window.dispatchEvent(new CustomEvent('mie-scroll-to', { detail: { selector: '#enquiry' } }));
  };

  const openDetails = (product: Product) => {
    setSelected(product);
    trackEvent({ name: 'product_detail_open', label: product.code });
  };

  const submitQuickQuote = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected || submitting) return;

    const now = Date.now();
    if (now - modalOpenedAtRef.current < MODAL_MIN_FILL_MS) {
      setModalError('Please review your details briefly before sending.');
      return;
    }
    if (modalLastSentAtRef.current && now - modalLastSentAtRef.current < MODAL_COOLDOWN_MS) {
      const waitSec = Math.ceil((MODAL_COOLDOWN_MS - (now - modalLastSentAtRef.current)) / 1000);
      setModalError(`Please wait ${waitSec}s before sending another quick quote request.`);
      return;
    }

    const data = new FormData(event.currentTarget);
    const fullName = stripUnsafeMarkup(String(data.get('fullName') || ''));
    const email = stripUnsafeMarkup(String(data.get('email') || ''));
    const companyCountryRaw = String(data.get('companyCountry') || '');
    const requirementRaw = stripUnsafeMarkup(String(data.get('requirement') || ''), true);
    const website = String(data.get('website') || '');

    if (fullName.length < 2 || fullName.length > 80) {
      setModalError('Enter your full name (2–80 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setModalError('Enter a valid email address.');
      return;
    }
    const { company, country } = splitCompanyAndCountry(companyCountryRaw);
    if (company.length < 2) {
      setModalError('Enter your company name and destination country.');
      return;
    }
    if (requirementRaw.length < 2) {
      setModalError('Enter your estimated order volume or container requirement.');
      return;
    }

    const quantitySummary = requirementRaw.split('\n')[0].slice(0, 80);
    const fullMessage = [`Contact: ${fullName}`, requirementRaw].join('\n');

    const parsed = EnquiryPayloadSchema.safeParse({
      company,
      country,
      email,
      phone: '',
      products: [selected.name],
      quantity: quantitySummary,
      message: fullMessage,
      website,
    });

    if (!parsed.success) {
      setModalError(parsed.error.issues[0]?.message ?? site.ui.validationError);
      return;
    }

    setModalError('');
    setSubmitting(true);
    trackEvent({ name: 'enquiry_submit_attempt', label: selected.code });

    const result = await submitEnquiry(parsed.data);
    setSubmitting(false);
    setModalLinks({ mailtoUrl: result.mailtoUrl, whatsappUrl: result.whatsappUrl });

    if (result.ok) {
      modalLastSentAtRef.current = Date.now();
      setModalSuccess(result.message);
      trackEvent({ name: 'enquiry_submit_success', label: selected.code });
      if (result.mode !== 'http') {
        window.location.href = result.mailtoUrl;
      }
    } else {
      setModalError(result.message);
      setModalSuccess('');
      trackEvent({ name: 'enquiry_submit_error', label: selected.code });
    }
  };

  return (
    <section id="products" ref={sectionRef} className="section catalog-section" aria-labelledby="products-title">
      <div className="catalog-rail">
        <div className="catalog-stage" ref={stageRef}>
          <div className="section-inner">
            <div className="catalog-heading">
              <div className="section-heading" data-reveal>
                <div className="section-heading-copy">
                  <p className="section-kicker">
                    <span className="section-number">{site.products.number}</span>
                    <span>/</span>
                    {site.products.eyebrow}
                  </p>
                  <h2 id="products-title" className="kinetic-heading">
                    {site.products.heading}
                  </h2>
                </div>
                <p>{site.products.intro}</p>
              </div>
              <div className="catalog-cue">
                <span>{site.products.cue}</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <path d="M3 12h17m-6-6 6 6-6 6" />
                </svg>
              </div>
            </div>
            {loadNotice && (
              <div className="catalog-status-note" role="status">
                <span>{loadNotice}</span>
                <button type="button" onClick={() => void refreshCatalog()} disabled={loading}>
                  {loading ? 'Refreshing...' : 'Retry'}
                </button>
              </div>
            )}
          </div>
          <div className="catalog-viewport">
            {products.length === 0 ? (
              <div className="section-inner catalog-empty-state">
                <p>No produce items available at the moment.</p>
                <button className="button button-small" type="button" onClick={() => void refreshCatalog()}>
                  Reload catalog
                </button>
              </div>
            ) : (
              <div className="product-track" ref={trackRef}>
                {products.map((product, index) => {
                  const featured = Boolean(product.featured);
                  const tones = ['featured', 'lavender', 'ivory', 'sage', 'sand', 'lavender', 'slate'];
                  const toneClass = featured ? 'featured' : `tone-${tones[index % tones.length]}`;
                  return (
                    <button
                      className={`product-card ${toneClass}`}
                      data-cursor={site.ui.cursorView}
                      type="button"
                      key={product.code}
                      onClick={() => openDetails(product)}
                      aria-haspopup="dialog"
                    >
                      {featured && <span className="featured-tag">{site.products.featured}</span>}
                      <span className="product-art">
                        <img src={product.image} width={600} height={600} decoding="async" alt="" />
                      </span>
                      <span className="product-meta">
                        <span className="product-code">{product.code}</span>
                        <span className="product-category">{product.category}</span>
                      </span>
                      <span className="product-name">{product.name}</span>
                      <span className="product-action">
                        <span>{site.products.detailsLabel}</span>
                        <span className="product-action-arrow" aria-hidden="true">
                          ↗
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
      <dialog
        ref={dialogRef}
        className="product-dialog"
        aria-labelledby="product-dialog-title"
        onCancel={() => setSelected(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setSelected(null);
        }}
      >
        {selected && (
          <div className="quick-quote-card">
            <button
              className="dialog-close"
              type="button"
              aria-label={site.ui.closeProductDetails}
              onClick={() => setSelected(null)}
            >
              ×
            </button>
            <div className="quick-quote-head">
              <div className="quick-quote-eyebrow">
                <span>QUICK QUOTATION REQUEST</span>
                <span className="quick-quote-code">{selected.code}</span>
              </div>
              <h3 id="product-dialog-title">{selected.name}</h3>
              <p className="quick-quote-subtitle">
                {selected.featured && selected.sourcing && selected.port && selected.fcl
                  ? `${selected.category} · Sourcing: ${selected.sourcing} · Port: ${selected.port} · ${selected.fcl.join(' / ')}`
                  : `${selected.category} · ${site.products.genericDetails}`}
              </p>
            </div>

            <form className="quick-quote-form" noValidate onSubmit={(e) => void submitQuickQuote(e)}>
              <div className="hp-field" aria-hidden="true">
                <label htmlFor="modal-company-website">Website</label>
                <input id="modal-company-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
              </div>

              <label className="quick-quote-field" htmlFor="modal-full-name">
                <span className="sr-only">Your Full Name</span>
                <input
                  id="modal-full-name"
                  name="fullName"
                  type="text"
                  maxLength={80}
                  autoComplete="name"
                  placeholder="Your Full Name *"
                  required
                />
              </label>

              <label className="quick-quote-field" htmlFor="modal-email">
                <span className="sr-only">Your Email Address</span>
                <input
                  id="modal-email"
                  name="email"
                  type="email"
                  maxLength={160}
                  autoComplete="email"
                  placeholder="Your Email Address *"
                  required
                />
              </label>

              <label className="quick-quote-field" htmlFor="modal-company-country">
                <span className="sr-only">Company Name and Target Destination Country</span>
                <input
                  id="modal-company-country"
                  name="companyCountry"
                  type="text"
                  maxLength={160}
                  autoComplete="organization"
                  placeholder="Company Name & Destination Country *"
                  required
                />
              </label>

              <label className="quick-quote-field" htmlFor="modal-requirement">
                <span className="sr-only">Estimated order volume or container requirement</span>
                <textarea
                  id="modal-requirement"
                  name="requirement"
                  rows={3}
                  maxLength={800}
                  placeholder="Estimated order volume / container requirement..."
                  required
                />
              </label>

              {modalError && (
                <p className="quick-quote-error" role="alert">
                  {modalError}
                </p>
              )}

              <button className="button quick-quote-submit" type="submit" disabled={submitting}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                  <path d="M22 2 11 13" />
                  <path d="m22 2-7 20-4-9-9-4 20-7Z" />
                </svg>
                <span>{submitting ? 'Preparing quote...' : 'Send Quote Request'}</span>
              </button>

              {modalSuccess && (
                <div className="quick-quote-success" role="status">
                  <p>{modalSuccess}</p>
                  {modalLinks && (
                    <div className="form-fallback-links">
                      <a href={modalLinks.mailtoUrl}>Open Email App ↗</a>
                      <a href={modalLinks.whatsappUrl} target="_blank" rel="noopener noreferrer">
                        Send on WhatsApp ↗
                      </a>
                    </div>
                  )}
                </div>
              )}

              <div className="quick-quote-footer">
                <button className="quick-quote-link" type="button" onClick={() => enquireFor(selected)}>
                  Add to multi-product enquiry form <span aria-hidden="true">↗</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </dialog>
    </section>
  );
}
