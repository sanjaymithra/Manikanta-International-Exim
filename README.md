# Manikanta International Exim

> B2B agricultural exports frontend platform for **Manikanta International Exim**, based in Andhra Pradesh, India — engineered with React, TypeScript, Vite, GSAP ScrollTrigger, Lenis, Zod validation, and strict frontend security & compliance controls.

---

## Overview

This repository houses the production frontend for Manikanta International Exim's export showcase and buyer enquiry portal. It is designed around an editorial botanical visual language, deterministic scroll choreography, self-hosted assets, clean backend API seams, and statutory disclosure gating aligned with Indian export and data protection requirements.

### Export Produce Catalog

- **Premium Teja Dry Red Chilli** (`P-001` — Featured; Guntur sourcing, Visakhapatnam loading port, 20 ft / 40 ft FCL options)
- **Premium Onions** (`P-002` — Vegetable)
- **G9 Banana** (`P-003` — Fruit)
- **Pomegranate** (`P-004` — Fruit)
- **G4 Green Chilli** (`P-005` — Fresh chilli)
- **P15 Papaya** (`P-006` — Fruit)
- **Semi-Husked Coconut** (`P-007` — Coconut)

---

## Key Highlights

- **Bespoke Motion & Navigation:** Smooth inertia scrolling (`Lenis`), hero glow particle canvas (`AmbientCanvas`), horizontally pinned produce showcase rail, sequential frosted step-by-step enquiry reveal (`03 / How an enquiry works`), left-to-right footer wordmark wipe, and a deterministic `requestAnimationFrame` scroll spy (`SiteNavigation`).
- **Quick Quotation & Multi-Product Enquiry:**
  - Clicking any catalog card opens a centered **Quick Quotation Request** modal pre-bound to that SKU with native cursor restoration, inline validation, honeypot protection, and submit cooldowns.
  - Dedicated `#enquiry` quote builder features searchable multi-product selection and automatic fallback to URL-encoded `mailto:` and WhatsApp links so buyer enquiries never dead-end.
- **Backend-Ready Seams:** Typed `fetch` client (`src/api/client.ts`), interchangeable `mockAdapter` / `httpAdapter` (`src/api/enquiries.ts`), runtime Zod schemas (`jitless: true` for strict CSP compatibility), and `getProducts()` catalog abstraction (`src/content/products.ts`).
- **Security & Compliance Hardening:**
  - Strict `Content-Security-Policy` (`script-src 'self'`), HSTS, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy` in `public/_headers` and `vercel.json`.
  - Zero third-party runtime CDN requests: self-hosted variable fonts (`@fontsource-variable/bricolage-grotesque`, `@fontsource-variable/dm-sans`) and compressed `.webp` imagery.
  - Sourcemaps and `console.*` / `debugger` calls stripped from production bundles.
  - Branded `/legal`, `/privacy-policy` (DPDP Act 2023 & IT Act), `/trade-terms`, `/accessibility`, `/403`, `/404`, `/500`, `/maintenance`, and app/section-level React Error Boundaries.
  - Prebuild `check:legal:strict` gate in `npm run build:prod` blocking release until required statutory identifiers in `src/content/legal.ts` are verified by the business owner.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | React 18, TypeScript 5, Vite 6 |
| **Routing** | React Router v7 |
| **Animation & Scroll** | GSAP 3 (`ScrollTrigger`), Lenis |
| **Validation & Schemas** | Zod v4 (`jitless: true`) |
| **Typography & Assets** | Self-hosted `@fontsource-variable/bricolage-grotesque`, `@fontsource-variable/dm-sans`, WebP |
| **Quality & Security** | ESLint 9, Prettier, Playwright E2E, custom dist & security audit scripts |

---

## Project Structure

```text
├── docs/                  # API contract, backend handoff, security headers, legal review & hardening report
├── public/                # Static WebP assets, favicon, security.txt, robots.txt, sitemap, host headers
├── scripts/               # Build guards (check-env, check-legal, check-dist, security-audit)
├── src/
│   ├── animation/         # SmoothScrollProvider & motion tokens
│   ├── api/               # Typed fetch wrapper & enquiry adapters (mock + HTTP + direct fallbacks)
│   ├── components/        # Chrome (nav, preloader, cursor, ErrorBoundary), hero & page sections
│   ├── content/           # Site copy, catalog service, and legal compliance registry
│   ├── hooks/             # Scroll reveal choreography & no-op analytics hook
│   ├── pages/             # Legal disclosures, DPDP privacy policy, trade terms & status pages
│   ├── schemas/           # Shared Zod runtime validation schemas
│   └── styles/            # Design tokens & responsive stylesheet
├── tests/                 # Playwright end-to-end verification suite
├── public/_headers        # Netlify / Cloudflare security headers
└── vercel.json            # Vercel headers & SPA rewrites
```

---

## Getting Started

### Prerequisites

- Node.js `>= 20`
- npm `>= 10`

### Local Setup

```sh
git clone https://github.com/sanjaymithra/Manikanta-International-Exim.git
cd Manikanta-International-Exim
npm install
cp .env.example .env.local
npm run dev
```

### Environment Variables

All public environment variables use the `VITE_` prefix and are documented in `.env.example`. Secret-named `VITE_` variables are rejected automatically during `prebuild`.

| Variable | Description | Default |
| :--- | :--- | :--- |
| `VITE_SITE_URL` | Canonical production site origin | Unset |
| `VITE_API_BASE_URL` | Backend API origin (`enquiries` & `products`); enables HTTP adapter when set | Unset (uses mock + direct fallback) |
| `VITE_TURNSTILE_SITE_KEY` | Optional public Cloudflare Turnstile site key | Unset (disabled) |
| `VITE_MAINTENANCE_MODE` | Set to `true` to serve the branded maintenance page | `false` |

---

## Scripts & Verification

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Vite development server |
| `npm run lint` | Run ESLint across `src/`, `scripts/`, and `tests/` |
| `npm run typecheck` | Run strict TypeScript typechecking (`app` + `node` projects) |
| `npm run security` | Run `npm audit`, environment variable checks, header checks, and static secret/path scan |
| `npm run check:legal` | Print verification status of statutory compliance fields in `src/content/legal.ts` |
| `npm run build` | Build production bundle (`sourcemap: false`, strips `console.*` / `debugger`) |
| `npm run build:prod` | Strict production build — fails if any required field in `src/content/legal.ts` is unverified |
| `npm run check:dist` | Scan `dist/` for `.map` artifacts, stray local paths, or forbidden literals |
| `npm run test:e2e` | Run Playwright E2E checks (all routes, 404, ErrorBoundary recovery, honeypot, encoding, CSP, zero console output) |
| `npm run verify` | Execute the full pipeline (`lint`, `typecheck`, `security`, `check:legal`, `build`, `check:dist`, `test:e2e`) |

---

## Documentation

- [API Contract](docs/API_CONTRACT.md) — Endpoint specifications, Zod JSON contracts, rate-limit expectations, and error shapes
- [Backend Handoff](docs/BACKEND_HANDOFF.md) — Environment activation, CORS/CSRF guidance, and deployment checklist
- [Security Headers](docs/SECURITY_HEADERS.md) — Header rationale and CSP notes
- [Legal Review Notes](docs/LEGAL_REVIEW.md) — Checklist of verified vs. owner-pending statutory details
- [Hardening Report](docs/HARDENING_REPORT.md) — Full summary of security, error resilience, and verification coverage

---

## Contact

- **Email:** [info@manikantainternationalexim.com](mailto:info@manikantainternationalexim.com)
- **Phone / WhatsApp:** `+91 7382474688`
- **Region:** Andhra Pradesh, India
