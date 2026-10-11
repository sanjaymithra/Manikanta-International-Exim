import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { getDevLegalPreviewFields, getPublicLegalFields, getVerifiedFieldValue, LEGAL_LAST_UPDATED } from '@/content/legal';
import { site } from '@/content/site';

function LegalLayout({ kicker, title, children }: { kicker: string; title: string; children: ReactNode }) {
  return (
    <main id="main-content" className="legal-page">
      <div className="section-inner legal-card">
        <div className="legal-header">
          <p className="section-kicker">{kicker}</p>
          <h1>{title}</h1>
          <p className="legal-updated">Last updated: {LEGAL_LAST_UPDATED}</p>
        </div>
        <div className="legal-body">{children}</div>
        <div className="legal-footer-actions">
          <Link className="button button-small" to="/">
            Back to home <span aria-hidden="true">↗</span>
          </Link>
          <a
            className="button button-outline button-small"
            href={`mailto:${site.contact.email}?subject=${encodeURIComponent(`Website notice — ${title}`)}`}
          >
            Report a problem <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </main>
  );
}

export function LegalInfoPage() {
  const fields = import.meta.env.DEV ? getDevLegalPreviewFields() : getPublicLegalFields();
  const displayName = getVerifiedFieldValue('entity_name') ?? site.name;

  return (
    <LegalLayout kicker="Statutory Disclosures" title="Company & Legal Information">
      <p>
        Disclosed statutory, trade registration, and grievance contact particulars for <strong>{displayName}</strong>. Only
        verified details are shown in public builds.
      </p>
      <dl className="legal-dl">
        {fields.map((field) => (
          <div className="legal-dl-row" key={field.id}>
            <dt>
              {field.label}
              {field.required && !field.verified && import.meta.env.DEV && (
                <span className="legal-dev-badge">OWNER TO PROVIDE</span>
              )}
            </dt>
            <dd>
              {field.verified && field.value
                ? field.value
                : import.meta.env.DEV
                  ? `OWNER TO PROVIDE${field.note ? ` — ${field.note}` : ''}`
                  : ''}
            </dd>
          </div>
        ))}
      </dl>
    </LegalLayout>
  );
}

export function PrivacyPolicyPage() {
  const entityName = getVerifiedFieldValue('entity_name') ?? site.name;
  const officerName = getVerifiedFieldValue('grievance_officer_name');
  const officerEmail = getVerifiedFieldValue('grievance_officer_email') ?? site.contact.email;

  return (
    <LegalLayout kicker="DPDP Act 2023 & IT Act Alignment" title="Privacy Policy">
      <section>
        <h2>1. Scope & Controller</h2>
        <p>
          This Privacy Policy explains how <strong>{entityName}</strong> handles business enquiry information submitted through
          this website in alignment with India’s Digital Personal Data Protection Act, 2023 (DPDP Act) and the Information
          Technology Act, 2000.
        </p>
      </section>
      <section>
        <h2>2. Data We Collect</h2>
        <p>
          When you use the enquiry form, we process only the business contact and order details you choose to provide: company
          name, country/region, optional reply email or phone number, selected produce items, requested quantity, and any
          specification notes in your message.
        </p>
      </section>
      <section>
        <h2>3. Purpose & Retention</h2>
        <p>
          Submitted information stays in your browser when preparing direct mailto/WhatsApp drafts, or is transmitted solely to
          respond to your B2B agricultural trade enquiry, confirm product specifications, and issue quotations. Enquiry records
          are retained only for as long as needed to handle commercial communication or comply with applicable Indian trade laws.
        </p>
      </section>
      <section>
        <h2>4. Cookies & Tracking</h2>
        <p>
          No tracking, behavioral profiling, or advertising cookies are used on this website. All web fonts and media assets are
          self-hosted without third-party analytics beacons.
        </p>
      </section>
      <section>
        <h2>5. Sharing & Disclosure</h2>
        <p>
          We do not sell or rent personal or corporate contact data. Details are used only by authorised export staff handling
          your trade request or where disclosure is required by applicable Indian law.
        </p>
      </section>
      <section>
        <h2>6. Children’s Data</h2>
        <p>
          This B2B trade platform is intended exclusively for commercial representatives aged 18 and above. We do not knowingly
          collect personal data of children under 18.
        </p>
      </section>
      <section>
        <h2>7. Your Rights & Grievance Redressal</h2>
        <p>
          Under the DPDP Act, 2023, you may request access, correction, updating, or erasure of your enquiry contact details, or
          withdraw consent for further commercial correspondence, by contacting our Grievance Officer:
        </p>
        <p>
          {officerName ? <strong>{officerName} — </strong> : null}
          <a className="status-email-link" href={`mailto:${officerEmail}`}>
            {officerEmail}
          </a>
        </p>
      </section>
    </LegalLayout>
  );
}

export function TradeTermsPage() {
  return (
    <LegalLayout kicker="Terms & Trade Notice" title="Terms of Use & Trade Disclaimer">
      <section>
        <h2>1. Indicative Product Information</h2>
        <p>
          Produce descriptions, codes, categories, and photography displayed on this website are representative and provided for
          general B2B enquiry convenience only. Natural agricultural harvests vary by season, grade, and lot.
        </p>
      </section>
      <section>
        <h2>2. No Binding Commercial Offer</h2>
        <p>
          Nothing on this website constitutes a binding offer, guaranteed pricing, fixed container availability, or commitment of
          specific Incoterms. Specifications, grade, packing, MOQ, pricing, port of loading, and shipment schedules are confirmed
          strictly per formal written quotation and executed sales contract.
        </p>
      </section>
      <section>
        <h2>3. Product-Specific Disclosures</h2>
        <p>
          Sourcing location (Guntur, Andhra Pradesh), port of loading (Visakhapatnam), and FCL container options (20 ft / 40 ft)
          listed on the site apply solely to Premium Teja Dry Red Chilli unless explicitly confirmed per enquiry for another
          product.
        </p>
      </section>
      <section>
        <h2>4. Regulatory & Shipment Documentation</h2>
        <p>
          Export, inspection, quality, and destination compliance documentation depend on the destination country’s import laws
          and buyer contract requirements and are issued per confirmed shipment.
        </p>
      </section>
      <section>
        <h2>5. Acceptable Use & Governing Law</h2>
        <p>
          Automated scraping, spam submissions, and unauthorised tampering with the enquiry endpoint are prohibited. These terms
          are governed by the laws of India, subject to appropriate courts in Andhra Pradesh, India.
        </p>
      </section>
    </LegalLayout>
  );
}

export function AccessibilityPage() {
  return (
    <LegalLayout kicker="Inclusive Access" title="Accessibility Statement">
      <section>
        <h2>Commitment</h2>
        <p>
          Manikanta International Exim is committed to ensuring accessible digital communication across desktop and mobile
          assistive technologies, aiming for conformance with WCAG 2.1 Level AA.
        </p>
      </section>
      <section>
        <h2>Implemented Measures</h2>
        <p>
          The site supports keyboard Tab navigation, visible focus outlines, semantic landmarks, native modal dialogs with Escape
          dismissal, WCAG AA color contrast across sections, and reduced-motion layout fallbacks respecting{' '}
          <code>prefers-reduced-motion</code>.
        </p>
      </section>
      <section>
        <h2>Feedback & Assistance</h2>
        <p>
          If you encounter an accessibility barrier or prefer product details in an alternate format, contact{' '}
          <a
            className="status-email-link"
            href={`mailto:${site.contact.email}?subject=${encodeURIComponent('Accessibility feedback')}`}
          >
            {site.contact.email}
          </a>{' '}
          or call {site.contact.phone}.
        </p>
      </section>
    </LegalLayout>
  );
}
