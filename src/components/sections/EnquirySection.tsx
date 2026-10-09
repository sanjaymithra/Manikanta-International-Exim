import { useEffect, useRef, useState, type FormEvent } from 'react';
import { submitEnquiry } from '@/api/enquiries';
import { site } from '@/content/site';
import { useAnalytics } from '@/hooks/useAnalytics';
import { EnquiryPayloadSchema } from '@/schemas/enquiry';

const SUBMIT_COOLDOWN_MS = 30000;
const MIN_FORM_FILL_MS = 800;

export function EnquirySection() {
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [productQuery, setProductQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [whatsappUrl, setWhatsappUrl] = useState<string>(site.contact.whatsapp);
  const [mailtoUrl, setMailtoUrl] = useState<string>(`mailto:${site.contact.email}`);
  const formRef = useRef<HTMLFormElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const mountedAtRef = useRef<number>(0);
  const lastSubmittedAtRef = useRef<number>(0);
  const { trackEvent } = useAnalytics();

  const turnstileSiteKey =
    typeof import.meta.env.VITE_TURNSTILE_SITE_KEY === 'string' ? import.meta.env.VITE_TURNSTILE_SITE_KEY.trim() : '';

  useEffect(() => {
    mountedAtRef.current = Date.now();
    const onProductSelect = (event: Event) => {
      const productName = (event as CustomEvent<{ name: string }>).detail.name;
      setSelectedProducts((current) => (current.includes(productName) ? current : [...current, productName]));
    };
    const onPointerDown = (event: PointerEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) setDropdownOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDropdownOpen(false);
    };
    window.addEventListener('mie-product-select', onProductSelect);
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mie-product-select', onProductSelect);
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const toggleProduct = (name: string) => {
    setSelectedProducts((current) => (current.includes(name) ? current.filter((item) => item !== name) : [...current, name]));
  };

  const normalizedQuery = productQuery.trim().toLowerCase();
  const filteredProducts = site.productList.filter(
    (product) =>
      !normalizedQuery ||
      product.name.toLowerCase().includes(normalizedQuery) ||
      product.category.toLowerCase().includes(normalizedQuery) ||
      product.code.toLowerCase().includes(normalizedQuery),
  );

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const now = Date.now();
    if (now - mountedAtRef.current < MIN_FORM_FILL_MS) {
      setFormError('Please take a moment to review your details before submitting.');
      return;
    }

    if (lastSubmittedAtRef.current && now - lastSubmittedAtRef.current < SUBMIT_COOLDOWN_MS) {
      const remainingSec = Math.ceil((SUBMIT_COOLDOWN_MS - (now - lastSubmittedAtRef.current)) / 1000);
      setFormError(`Please wait ${remainingSec}s before sending another enquiry.`);
      return;
    }

    const data = new FormData(event.currentTarget);
    const candidate = {
      company: String(data.get('company') || ''),
      country: String(data.get('country') || ''),
      email: String(data.get('email') || ''),
      phone: String(data.get('phone') || ''),
      products: selectedProducts,
      quantity: String(data.get('quantity') || ''),
      message: String(data.get('message') || ''),
      website: String(data.get('website') || ''),
      turnstileResponse: String(data.get('cf-turnstile-response') || '') || undefined,
    };

    const parsed = EnquiryPayloadSchema.safeParse(candidate);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      setFormError(firstIssue?.message ?? site.ui.validationError);
      setSubmitted(false);
      return;
    }

    setFormError('');
    setSubmitting(true);
    trackEvent({ name: 'enquiry_submit_attempt' });

    const result = await submitEnquiry(parsed.data);
    setSubmitting(false);

    setMailtoUrl(result.mailtoUrl);
    setWhatsappUrl(result.whatsappUrl);

    if (result.ok) {
      lastSubmittedAtRef.current = Date.now();
      setSuccessMessage(result.message);
      setSubmitted(true);
      trackEvent({ name: 'enquiry_submit_success' });
      if (result.mode !== 'http') {
        window.location.href = result.mailtoUrl;
      }
    } else {
      setFormError(result.message);
      setSubmitted(false);
      trackEvent({ name: 'enquiry_submit_error' });
    }
  };

  return (
    <section id="enquiry" className="section enquiry-section" aria-labelledby="enquiry-title">
      <div className="section-inner enquiry-layout">
        <div className="enquiry-intro" data-reveal>
          <p className="section-kicker">
            <span className="section-number">{site.enquiry.number}</span>
            <span>/</span>
            {site.enquiry.eyebrow}
          </p>
          <h2 id="enquiry-title">{site.enquiry.heading}</h2>
          <p>{site.enquiry.intro}</p>
          <div className="contact-lines">
            <a href={`mailto:${site.contact.email}`}>
              <span aria-hidden="true">↗</span>
              {site.contact.email}
            </a>
            <a href={site.contact.whatsapp} target="_blank" rel="noopener noreferrer">
              <span aria-hidden="true">↗</span>
              {site.contact.phone}
            </a>
          </div>
        </div>

        <form ref={formRef} className="quote-form" onSubmit={submit} noValidate>
          <div className="hp-field" aria-hidden="true">
            <label htmlFor="company-website">Website</label>
            <input id="company-website" name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="company">
                {site.enquiry.fields.company} <span className="required-mark">*</span>
              </label>
              <input
                id="company"
                name="company"
                maxLength={120}
                autoComplete="organization"
                placeholder={site.enquiry.placeholders.company}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="country">
                {site.enquiry.fields.country} <span className="required-mark">*</span>
              </label>
              <input
                id="country"
                name="country"
                maxLength={80}
                autoComplete="country-name"
                placeholder={site.enquiry.placeholders.country}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="enquiry-email">Business email</label>
              <input
                id="enquiry-email"
                name="email"
                type="email"
                maxLength={160}
                autoComplete="email"
                placeholder="buyer@company.com"
              />
            </div>
            <div className="field">
              <label htmlFor="enquiry-phone">Phone / WhatsApp</label>
              <input id="enquiry-phone" name="phone" type="tel" maxLength={32} autoComplete="tel" placeholder="+91 90000 00000" />
            </div>
            <div className="field field-full">
              <label htmlFor="product-search">
                {site.enquiry.fields.products} <span className="required-mark">*</span>
              </label>
              <div className={`product-select${dropdownOpen ? ' is-open' : ''}`} ref={dropdownRef}>
                {selectedProducts.length > 0 && (
                  <div className="product-chips" aria-label="Selected products">
                    {selectedProducts.map((name) => (
                      <span className="product-chip" key={name}>
                        <span>{name}</span>
                        <button type="button" aria-label={`Remove ${name}`} onClick={() => toggleProduct(name)}>
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="product-search-bar">
                  <svg
                    className="product-search-icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-3.5-3.5" />
                  </svg>
                  <input
                    id="product-search"
                    type="text"
                    role="combobox"
                    maxLength={80}
                    aria-expanded={dropdownOpen}
                    aria-controls="product-dropdown-list"
                    aria-autocomplete="list"
                    placeholder={site.enquiry.placeholders.productsSearch}
                    value={productQuery}
                    onFocus={() => setDropdownOpen(true)}
                    onChange={(event) => {
                      setProductQuery(event.target.value);
                      if (!dropdownOpen) setDropdownOpen(true);
                    }}
                  />
                  {productQuery && (
                    <button
                      className="product-search-clear"
                      type="button"
                      aria-label="Clear search"
                      onClick={() => setProductQuery('')}
                    >
                      ×
                    </button>
                  )}
                  <button
                    className="product-dropdown-toggle"
                    type="button"
                    aria-label={dropdownOpen ? 'Close product list' : 'Open product list'}
                    aria-expanded={dropdownOpen}
                    aria-controls="product-dropdown-list"
                    onClick={() => setDropdownOpen((open) => !open)}
                  >
                    {selectedProducts.length > 0 && <span className="product-count">{selectedProducts.length}</span>}
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </button>
                </div>
                {dropdownOpen && (
                  <div className="product-dropdown-panel" id="product-dropdown-list" role="listbox" aria-multiselectable="true">
                    {filteredProducts.length > 0 ? (
                      filteredProducts.map((product) => {
                        const checked = selectedProducts.includes(product.name);
                        return (
                          <button
                            key={product.code}
                            type="button"
                            role="option"
                            aria-selected={checked}
                            className={`product-dropdown-item${checked ? ' is-selected' : ''}`}
                            onClick={() => toggleProduct(product.name)}
                          >
                            <span className="product-dropdown-check" aria-hidden="true">
                              {checked ? '✓' : ''}
                            </span>
                            <img
                              className="product-dropdown-thumb"
                              src={product.image}
                              width={38}
                              height={38}
                              loading="lazy"
                              decoding="async"
                              alt=""
                            />
                            <span className="product-dropdown-meta">
                              <strong>{product.name}</strong>
                              <span>
                                {product.code} · {product.category}
                              </span>
                            </span>
                          </button>
                        );
                      })
                    ) : (
                      <p className="product-dropdown-empty">No products match "{productQuery}".</p>
                    )}
                    <div className="product-dropdown-foot">
                      <span>{selectedProducts.length} selected</span>
                      <div className="product-dropdown-foot-actions">
                        {selectedProducts.length > 0 && (
                          <button type="button" onClick={() => setSelectedProducts([])}>
                            Clear all
                          </button>
                        )}
                        <button type="button" className="is-done" onClick={() => setDropdownOpen(false)}>
                          Done
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="field field-full">
              <label htmlFor="quantity">
                {site.enquiry.fields.quantity} <span className="required-mark">*</span>
              </label>
              <input id="quantity" name="quantity" maxLength={80} placeholder={site.enquiry.placeholders.quantity} required />
            </div>
            <div className="field field-full">
              <label htmlFor="message">{site.enquiry.fields.message}</label>
              <textarea id="message" name="message" maxLength={1500} placeholder={site.enquiry.placeholders.message} />
            </div>
          </div>
          {turnstileSiteKey && (
            <div className="turnstile-slot" data-sitekey={turnstileSiteKey} aria-label="Verification widget" />
          )}
          <p className="form-error" role="alert">
            {formError}
          </p>
          <div className="form-actions">
            <button className="button" type="submit" disabled={submitting} data-magnetic>
              {submitting ? 'Preparing enquiry...' : site.enquiry.submit}
              <span aria-hidden="true">↗</span>
            </button>
            <p className="form-helper">{site.enquiry.helper}</p>
          </div>
          <div className={`form-success${submitted ? ' is-visible' : ''}`} aria-live="polite">
            <span>{successMessage || site.enquiry.success}</span>
            <div className="form-fallback-links">
              <a className="whatsapp-link" href={mailtoUrl}>
                Open email app ↗
              </a>
              <a className="whatsapp-link" href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                {site.enquiry.whatsapp} ↗
              </a>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
