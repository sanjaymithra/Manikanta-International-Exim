# Hardening Audit & Production Readiness Report

**Repository:** Manikanta International Exim (`manikanta`)  
**Branch:** `hardening` (branched from `final-audit`)  
**Scope:** Frontend-only security hardening, backend-ready API seams & Zod contracts, resilient routing/error handling, Indian EXIM & DPDP Act 2023 legal compliance scaffolding, and automated build/E2E verification.  
**Design Policy:** Approved light botanical/neutral/lavender visual identity, layout, copy tone, and Lenis + GSAP animations were preserved untouched.

---

## 1. Summary Status

- `npm run verify` **PASSED** (ESLint, TypeScript `app` + `node`, dependency security audit + static leak checks, legal gate inventory, Vite production build, `dist/` artifact scan, Playwright E2E suite).
- **Production deployment (`npm run build:prod`) is BLOCKED** (`exit 1`) because **8 REQUIRED legal identifier fields** in `src/content/legal.ts` remain unverified and await confirmation from the business owner.

---

## 2. Changes Fixed & Implemented by Area

### A. Security & Supply Chain
- **Dependency pinning & audit:** Added exact-pinned `react-router-dom` and `zod` dependencies (`package.json` / `package-lock.json`); `npm audit` reports **0 vulnerabilities**.
- **Secrets & path leak prevention:** Added `.gitignore` rule for `.env` and `.env.*` (except `.env.example`), created `.env.example` with public-only `VITE_` variable templates (`VITE_SITE_URL`, `VITE_API_BASE_URL`, `VITE_TURNSTILE_SITE_KEY`, `VITE_MAINTENANCE_MODE`), added `scripts/check-env.mjs` as a `prebuild` guard rejecting secret-like `VITE_` variable names (`SECRET`, `PRIVATE`, `PASSWORD`, `TOKEN`, `APIKEY`, `PRIVATE_KEY`, `ACCESS_KEY`, `AUTH`), and sanitized local filesystem paths and loopback references from documentation files (`README.md`, `qa/issues.md`, `qa/report.md`, `qa/final-report.md`).
- **Build hardening (`vite.config.ts`):** Disabled sourcemaps (`sourcemap: false`), stripped all `console.*` and `debugger` statements (`esbuild: { drop: ['console', 'debugger'], legalComments: 'none' }`), split vendor/motion/validation chunks, and added `eslint` `no-console: 'error'` across `src/`.
- **Asset & metadata hygiene:** Stripped EXIF metadata from `public/logo-mie.png` and verified SVG markup is clean without editor metadata. Added `public/.well-known/security.txt` (contact `info@manikantainternationalexim.com`, expires `2027-12-01T00:00:00.000Z`) and `public/robots.txt`.
- **Form input & anti-abuse (`src/schemas/enquiry.ts`, `src/components/sections/EnquirySection.tsx`, `src/api/enquiries.ts`):**
  - Enforced strict length bounds, character patterns, control-character/CRLF stripping, and HTML tag sanitization via `stripUnsafeMarkup`.
  - Properly URL-encoded all `mailto:` and `https://wa.me` payload parameters to prevent header/query injection.
  - Added a hidden honeypot field (`website`), minimum fill-time guard (`800ms`), client-side submit cooldown (`30s`), and a conditional Cloudflare Turnstile slot activated only when `VITE_TURNSTILE_SITE_KEY` is configured (no third-party script loads when unset).
  - Kept frontend free of `localStorage`/`sessionStorage` personal data or tokens, `dangerouslySetInnerHTML`, `eval`, or raw error stack exposure.
  - Configured Zod with `z.config({ jitless: true })` so schema validation never triggers JIT `new Function()` probes under strict CSP (`script-src 'self'`).

### B. Security Headers Applied (`public/_headers` & `vercel.json`)
Documented in `docs/SECURITY_HEADERS.md`:
- `Content-Security-Policy`: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self' mailto: https://wa.me; object-src 'none'; upgrade-insecure-requests` *(Note: `style-src 'unsafe-inline'` is retained only for GSAP/Lenis inline runtime transforms/clip-paths; `script-src` has zero `'unsafe-inline'` or `'unsafe-eval'`.)*
- `Strict-Transport-Security`: `max-age=63072000; includeSubDomains; preload`
- `X-Content-Type-Options`: `nosniff`
- `Referrer-Policy`: `strict-origin-when-cross-origin`
- `Permissions-Policy`: disables camera, microphone, geolocation, payment, usb, magnetometer, gyroscope, accelerometer
- `Cross-Origin-Opener-Policy`: `same-origin`
- `X-Frame-Options`: `DENY`
- Immutable cache headers on `/assets/*` and SPA fallback rewrites (`public/_redirects`, `vercel.json`).

### C. Backend-Ready Seams & Data Contracts (Frontend-Only)
- **Schemas (`src/schemas/product.ts`, `src/schemas/enquiry.ts`):** Typed Zod v4 (`jitless`) runtime validators and TypeScript types (`ProductSchema`, `ProductListSchema`, `EnquiryPayloadSchema`, `EnquiryResponseSchema`).
- **Typed HTTP Client (`src/api/client.ts`):** `apiRequest` wrapper around `fetch` reading `VITE_API_BASE_URL` with `AbortController` `10000ms` timeout, `credentials: 'omit'`, safe JSON parsing, `ApiClientError`, and idempotent `GET`-only retry.
- **Submission Adapters (`src/api/enquiries.ts`):** Unified `submitEnquiry` supporting `mockAdapter` (default local mode when `VITE_API_BASE_URL` is unset) and `httpAdapter` (when `VITE_API_BASE_URL` is set), plus sanitized `buildEnquiryLinks` for `mailto:` / `https://wa.me` fallback so buyer enquiries never dead-end.
- **Product Data Interface (`src/content/products.ts`):** Extracted static product catalog behind `getStaticProducts()` and async `getProducts()` (switches to `GET /api/v1/products` when an API base URL is configured).
- **Analytics Hook (`src/hooks/useAnalytics.ts`):** Zero-cookie, no-op event interface ready for privacy-preserving instrumentation if opted in later.
- **Handoff Docs:** Written to `docs/API_CONTRACT.md` and `docs/BACKEND_HANDOFF.md`.

### D. Routing, Resilience & Error Handling
- **Router & Scroll Compatibility (`src/main.tsx`, `src/App.tsx`):** Added `BrowserRouter` with dedicated route restoration and smooth hash scrolling compatible with Lenis/GSAP `ScrollTrigger`.
- **Error Boundaries (`src/components/chrome/ErrorBoundary.tsx`):** App-level boundary (`ServerErrorPage`) and per-section boundaries across homepage sections (re-calling `ScrollTrigger.refresh()` cleanly if a section falls back so pinned sections never collide).
- **Branded Status Pages (`src/pages/StatusPages.tsx`):** Implemented `NotFoundPage` (with CSS/SVG orbit visual), `ServerErrorPage` (`/500`), `ForbiddenPage` (`/403`), `MaintenancePage` (`/maintenance` and `VITE_MAINTENANCE_MODE` toggle), and `OfflineBanner` (`navigator.onLine` listener), plus `<noscript>` fallback in `index.html`.
- **SEO & Metadata (`index.html`, `public/sitemap.xml`):** Verified `<title>`, canonical URL, Open Graph & Twitter metadata, favicon/apple-touch-icon, `theme-color`, `sitemap.xml`, and `Organization` JSON-LD using verified business details only.

### E. Indian EXIM & Legal Compliance Architecture
- **`src/content/legal.ts`:** Typed legal registry storing `value`, `verified` boolean, and `required` flag per identifier. Fields render on the public site only when `verified === true`.
- **Public Disclosure & Policy Pages (`src/pages/LegalPages.tsx`, `src/components/sections/SiteFooter.tsx`):**
  - Footer legal summary block + verified bank/AD/PAN non-disclosure note + zero-tracking-cookies notice.
  - `/legal` (`LegalInfoPage`), `/privacy` (`PrivacyPolicyPage` aligned to India's DPDP Act 2023 and IT Act), `/terms` (`TradeTermsPage` covering Terms of Use + B2B Trade Disclaimer), and `/accessibility` (`AccessibilityPage`).
  - Draft legal review note stored outside the public UI at `docs/LEGAL_REVIEW.md`.
- **Enforcement Scripts (`scripts/check-legal.mjs`):**
  - `npm run check:legal` inventories verified vs. unverified fields (non-fatal in dev).
  - `npm run check:legal:strict` (used by `npm run build:prod`) fails (`exit 1`) while any `required: true` field has `verified: false`.

---

## 3. Legal Fields Status (`src/content/legal.ts`)

Currently **4 of 15 fields** are verified (`bank_ad_pan_policy`, `business_email`, `business_phone`, `grievance_officer_email`).

### REQUIRED Fields Unverified — Blocking `npm run build:prod` (8)
Collect these exact verified details from the business owner and set `verified: true` in `src/content/legal.ts`:
1. `entity_name` — Registered legal entity name and constitution (Proprietorship / Partnership / LLP / Pvt Ltd)
2. `registration_id` — Registration / CIN / LLPIN / Partnership number
3. `registered_address` — Full registered business street address (with PIN code)
4. `iec_number` — DGFT Importer-Exporter Code (IEC)
5. `gstin` — Goods & Services Tax Identification Number (GSTIN)
6. `apeda_rcmc` — APEDA Registration / RCMC number & validity (or confirmation if not applicable)
7. `business_hours` — Official business hours and timezone (IST)
8. `grievance_officer_name` — Designated Grievance / Contact Officer name for DPDP requests

### OPTIONAL Fields Unverified (3)
9. `fssai_license` — FSSAI licence number (if applicable to supplied SKUs)
10. `phytosanitary_note` — NPPO / Plant Quarantine phytosanitary process statement (confirm wording if offered per shipment)
11. `response_promise` — Confirmed enquiry response SLA (do not publish without confirmation)

---

## 4. What the Backend Developer Needs to Know

See `docs/API_CONTRACT.md` and `docs/BACKEND_HANDOFF.md` for full schemas and cURL examples:
1. **Activating the backend:** Set `VITE_API_BASE_URL` (e.g. `https://api.manikantainternationalexim.com`) at build time. Notice: if built with an external API origin, also add that API origin to `connect-src` in `public/_headers` and `vercel.json`.
2. **Expected Endpoints:**
   - `POST /api/v1/enquiries` — validates payload matching `EnquiryPayloadSchema` (including honeypot `website === ""` and Turnstile token when enabled), enforces server-side rate limiting & CSRF/origin checks, returns `EnquiryResponseSchema`.
   - `GET /api/v1/products` — returns JSON array or `{ products: [...] }` matching `ProductListSchema` with safe caching headers.
3. **Resilient Fallback:** Whenever `VITE_API_BASE_URL` is unset or an HTTP submission fails/times out, the UI displays an error state and preserves the prefilled `mailto:` and `https://wa.me` links so B2B enquiries never fail silently.
4. **Bot Protection:** If enabling Cloudflare Turnstile, set `VITE_TURNSTILE_SITE_KEY` in the frontend build env, add `https://challenges.cloudflare.com` to CSP `script-src`/`frame-src` as documented, and verify the token server-side against Cloudflare's `siteverify` endpoint.

---

## 5. Verification Coverage & Gaps / Limitations

- **Verified Checks (`npm run verify`):**
  - ESLint (`src`, `scripts`, `tests`)
  - TypeScript (`tsconfig.app.json` and `tsconfig.node.json`)
  - `npm audit`, `scripts/check-env.mjs`, `scripts/security-audit.mjs`
  - `scripts/check-legal.mjs`
  - Production `vite build` (`sourcemap: false`, console/debugger stripped)
  - `scripts/check-dist.mjs` (scans `dist/` for `.map` files, forbidden debug/leak strings, personal paths, unencoded secrets)
  - Playwright E2E suite (`tests/e2e.mjs`): validates all routes (`/`, `/legal`, `/privacy`, `/terms`, `/accessibility`, `/403`, `/500`, `/maintenance`), random 404 fallback, forced section ErrorBoundary (`?sectionError=route`), form validation, honeypot rejection, CRLF/HTML sanitization, `mailto:` / `wa.me` encoding, 30s cooldown, CSP header compliance with zero violations, zero console output in production preview, and zero third-party network requests.
- **Visual QA (`qa/visual-qa.mjs`):** Executed across `1440`, `1280`, `1024`, `768`, and `390` viewports against production preview (`consoleEvents: 0`, `overflows: 0`, `behaviorFlags: 0`) and visually inspected via contact sheets.
- **Gaps / Items Not Executed:**
  1. `gitleaks` and `trufflehog` CLI scanners were not installed on the local environment; secret/path scanning relied on `scripts/security-audit.mjs`, `scripts/check-dist.mjs`, and `grep` checks across working tree and git history instead.
  2. Cloudflare Turnstile widget is a conditional placeholder slot only (no live site key or external Cloudflare challenge script is loaded until `VITE_TURNSTILE_SITE_KEY` is provided and CSP is updated for `challenges.cloudflare.com`).
  3. Legal policy pages (`/privacy`, `/terms`, `/legal`, `/accessibility`) must be reviewed by a qualified Indian legal professional alongside the owner-confirmed identifiers before launch (`docs/LEGAL_REVIEW.md`).
