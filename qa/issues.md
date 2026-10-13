# Visual QA Issues — Round 1

- [1440, 1280, 768, 390] [Global / Typography] `--font-sans` in `tokens.css` references `'DM Sans'`, while `@fontsource-variable/dm-sans` registers `'DM Sans Variable'`, causing body and UI copy to fall back to `'Avenir Next'` / system sans and `.route-pin text` to hardcode `'DM Sans'`. [Update `--font-sans` in `src/styles/tokens.css` to `'DM Sans Variable', 'DM Sans', 'Avenir Next', Avenir, sans-serif` and use `var(--font-sans)` in `.route-pin text`.]

- [1440, 1280, 768, 390] [Footer] `.footer-wordmark span` uses `width: 0 -> 100%` inside `position: absolute; inset: 0;` while `.footer-wordmark` is `text-align: center`, so the gold `MIE` fill starts at the left edge instead of aligning with the centered outline `MIE` (creating a misaligned `MMIE`/`MIEE` ghost) and its ScrollTrigger `end: 'top 36%'` never reaches 100% at the bottom of the page. [Keep `.footer-wordmark span` centered identically with `width: 100%; text-align: center;` and animate `clip-path: inset(0 100% 0 0)` to `clip-path: inset(0 0% 0 0)` with ScrollTrigger `end: 'bottom bottom'` so it aligns pixel-for-pixel and fills cleanly to 100%.]

- [1440, 1280] [Why MIE] `.sample-enquiry` has `grid-column: 2` inside `.why-stack`, forcing CSS Grid to create two implicit columns so `.why-card` 1 & 3 collide in column 1 and `.sample-enquiry` overlaps sticky `.why-card:nth-child(2)` ("Andhra Pradesh base") in column 2. [Remove `grid-column: 2` from `.sample-enquiry` so `.why-stack` renders as a clean single-column sticky stack followed by the sample enquiry note, with proper z-index layering and spacing.]

- [1440, 1280, 768, 390] [Why MIE & Contact/Enquiry] `.why-intro p` and `.enquiry-intro p` have zero top margin due to Tailwind Preflight's `p { margin: 0; }`, causing paragraph copy to sit too close to the `h2` descenders above it. [Add `margin: 1rem 0 0;` to `.why-intro p` and `.enquiry-intro p`.]

- [1440, 1280] [Product Catalog] `.catalog-heading` sits outside `.catalog-rail`, so when `.catalog-stage` pins (`min-height: 100svh; align-items: center`), the heading scrolls partly behind the navbar (1280 step-06) and leaves a ~220px blank navy void above the product cards (1440 step-07). [Include `.catalog-heading` inside `.catalog-stage` (or keep it in the pinned desktop stage with balanced top padding) so the heading stays visible above the cards with no huge empty gap.]

- [1440, 1280, 768, 390] [Product Catalog] `.product-action` ("Product details") uses `margin-top: 1rem` instead of `margin-top: auto`, causing the action row and divider line to sit at uneven heights between 1-line and 2-line product titles. [Set `.product-action { margin-top: auto; }` and give `.product-category` `margin-bottom: 1rem;` so all card action baselines align evenly.]

- [1440, 1280, 768, 390] [Trade Route & FAQ] On light cream sections (`.route-section` and `.faq-section`), `.section-kicker .section-number` inherits `--color-gold-light` (`#e3c26a`) over `#f6eedc`, resulting in ~1.5:1 low-contrast section numbers (`03`, `06`), and `.route-section .section-kicker` wraps onto two lines unnecessarily. [Override `.route-section .section-number, .faq-section .section-number` to `#89641a` and allow `.section-kicker` sufficient line room / cleaner wrap behavior.]

- [1440, 1280, 768, 390] [Trade Route] In `.route-map`, the Guntur `(478, 224)` and Visakhapatnam `(488, 198)` markers are only ~28 SVG units apart on a full-world `viewBox="0 0 700 470"`, so the aircraft icon covers the Guntur pin and hides the dashed route path, and labels are tiny on mobile. [Zoom/frame the `.route-map` SVG onto South Asia & the Bay of Bengal (or adjust the map scale/regional focus and marker separation) so Guntur, Visakhapatnam, the dashed trade route, and the aircraft icon are clearly separated and legible across all viewports.]

- [1440, 1280, 768, 390] [How It Works] `.process-step` applies `opacity: .52` to the entire step row (including `.process-node`), making the `#081735` circle semi-transparent so the glowing gold `.process-path` line shines directly through the inactive step numbers `01`–`04`, and reduces inactive step body copy contrast. [Keep `.process-step` at `opacity: 1` with solid `#081735` background on `.process-node` so the circle masks the vertical line cleanly, and dim only inactive step text (`0.68`) and node border/number color.]

- [768, 390] [How It Works] `.process-counter` (`01`–`04`) in the bottom-right of `.process-visual` overlaps step 4's description text (`"Confirm shipment details directly with MIE."`). [On `<= 780px`, position `.process-counter` at the top-right of `.process-intro` / `.process-visual` (or reserve right padding / place cleanly above the steps) and on desktop reserve `padding-right: 5.5rem` on `.process-steps` so the counter never overlaps step copy.]

- [390] [About] `.principle-card` has `[data-reveal]` with `revealStart: 'top 80%'` inside `.principle-grid` (`background: var(--color-line)`), causing an un-revealed card entering the bottom 20% of the viewport (`390/step-02.png`) to appear as a blank translucent grey rectangle. [Trigger `[data-reveal]` earlier (`top 92%`), and set `.principle-grid` background to `#081735` with explicit card borders or reveal inner card content rather than hiding the entire card surface.]

- [1440, 1280, 768, 390] [About] `.about-watermark` (`opacity: .075`) sits behind the `40 ft` counter text with a bright circular disc edge crossing through the counter column (`768/step-06.png`, `1440/step-04.png`). [Lower `.about-watermark` opacity to `0.038` and position it subtly below/right so it never reduces counter legibility.]

- [390, 768, 1440] [Hero] `.hero-scroll-line` at `left: 1.5rem` intersects the hero copy `"We help you source."` on `390px` mobile (`390/step-00.png`), and `.hero-scroll-label` ("SCROLL TO EXPLORE") has effective opacity `0.32`, making contrast too low on dark navy. [Reposition `.hero-scroll-line` cleanly below/outside the text area (centered above `.hero-scroll-label` on mobile or hidden when narrow) and increase `.hero-scroll` contrast (`opacity: 0.78`, `color: var(--color-paper-muted)`).]

- [390, 768] [Enquiry & Footer] Product checkbox rows (`.product-option`) and compact links (`.contact-lines a`, `.footer-contact a`, `.footer-social a`, `.dialog-close`) have touch target heights below 44px on mobile. [Increase `.product-option` minimum height/padding (`min-height: 2.6rem; align-items: center;`) and give `.dialog-close` `2.75rem`, `.contact-lines a` and footer links comfortable tap targets.]

- [768, 390] [QA Script] `qa/visual-qa.mjs` flags `window.history.replaceState(null, '', '#products')` as `unexpected-page-navigation` during mobile nav link click testing, checks `'DM Sans'` instead of `'DM Sans Variable'` in `document.fonts`, and doesn't perform a full scroll-back animation replay check or capture interactive modal/menu/FAQ states. [Update `qa/visual-qa.mjs` to distinguish hash updates from full document reloads, check loaded `DM Sans Variable` font face, verify scroll-back animation stability across steps, and verify interactive states.]

# Visual QA Issues — Round 2

- [1280] [Product Catalog] At `1280x720` (`step-06.png`–`step-10.png`), `.catalog-stage` (`padding-top: calc(var(--nav-height) + .5rem)` + `.catalog-heading` + `.product-card` `min-height: 20.5rem`) slightly exceeds 720px, clipping the bottom ~4px of the `.product-card` rounded borders against the bottom of the viewport. [Compact `.catalog-stage`, `.catalog-heading`, `.product-track`, `.product-card`, and `.product-art` inside `@media (max-height: 760px) and (min-width: 781px)` so all cards clear the bottom edge comfortably.]

- [1440, 1280] [Why MIE] Sticky `.why-card` elements with `1.25rem` (`20px`) step offsets stack directly on top of each other's copy, clipping `"Based in Andhra Pradesh, India."` behind card 3 (`1280/step-25.png`) and hiding card 1's title. [Use `position: relative; top: auto;` on `.why-card` so the three cards remain cleanly separated while `.why-intro` stays sticky on the left.]

- [768] [About] At `step-04.png`, the `40 ft` counter is caught at `39 ft` due to the `0.9s` counter duration still finishing after scroll settle. [Reduce `motion.duration.counter` from `0.9` to `0.55` in `src/animation/motion.ts` so counters finish crisply as they enter view.]

# Visual QA Issues — Round 3

Zero visual, layout, overflow, console, or behavioral issues found across 1440×900, 1280×720, 768×1024, and 390×844.


# Visual QA Issues — Round 4 (Design Refinement & Post-Redesign Verification)

- [1440, 1280, 768, 390] [Hero] Previous hero imagery depicted only dry red chillies over rice terraces and the headline (`"Agricultural trade, considered."`) paired with neutral washed-out page sections below the fold. [Replaced `public/hero-bg.jpg` with a broad farm-produce spread (red chillies, red onions, green chillies, bananas, papayas, pomegranates, coconuts) overlooking a container ship at sea, changed `<h1>` in `src/content/site.ts` and `src/components/hero/Hero.tsx` to `Manikanta International Exim`, restricted frosted glassmorphism (`backdrop-filter: blur(...)`) exclusively to the hero landing (`.hero-glass-card`, `.hero .button-outline`, `.hero-scroll-label`), and updated `src/styles/global.css` with solid matte cards and varied botanical sage, lavender, warm oat-linen, sand, and deep forest section tones.]

- [768, 390] [Hero] On `<= 780px` viewports, `.hero-scroll-line` at `bottom: 2.75rem` slightly touched the top border of `.hero-scroll-label` (`SCROLL TO EXPLORE` at `bottom: 1.35rem`). [Adjusted `.hero-scroll-line` at `@media (max-width: 780px)` in `src/styles/global.css` to `bottom: 3.45rem; height: 1.15rem;` and re-verified zero overlap in `qa/768/step-00.png` and `qa/390/step-00.png`.]


# Final Pre-Submission Audit — Issues Found (Round 5)

- [1440, 1280, 1024, 768, 390] [Performance / Preloader] `Preloader` in `src/App.tsx` enforces a minimum `1850ms` full-screen blocking overlay, preloads all 7 product images before revealing the hero, and calls `setLoadingProgress` on `<App />` up to ~100 times during load — triggering repeated full-tree React re-renders (`Mobile Lighthouse Performance: 51`, `TBT: 2,270ms`, `LCP: 4.6s`). [Isolate Preloader state locally, stop blocking hero visibility behind an artificial 1.85s timer, preload only critical hero + primary font assets in `index.html`, and let below-the-fold product images load cleanly without stalling initial paint.]

- [1440, 1280, 1024, 768, 390] [Performance / Assets] `public/hero-bg.jpg` (`688 KiB`), `public/logo-mie-transparent.png` (`211 KiB`), and `public/product-images/*.jpg` (`140–215 KiB` each, `~1.3 MiB` total) are unoptimized JPEG/PNG files and lack explicit `width`/`height` attributes (`decoding="async"` / `fetchpriority="high"`). [Convert hero and product imagery to compressed `.webp`, generate a compact `160×160` WebP logo for navbar/footer, compress `public/logo-mie.png` for OG/favicon, add explicit `width`/`height` attributes on all `<img>` tags, and add `<link rel="preload" as="image" href="/hero-bg.webp" fetchpriority="high">` in `index.html`.]

- [1440, 1280, 1024, 768, 390] [Color & Contrast / WCAG AA] Sage surfaces `.principle-card:nth-child(1)` (`#738d7b`), `.why-card:nth-child(1)` (`#6b8675`), `.process-section`/`.process-stage` (`#607b69`), and form input placeholders (`#6e726f` on `#efeae0`) fall between `3.2:1` and `4.07:1` contrast for small/normal text (`LARGE-ONLY`). [Deepen those sage fills proportionally (`#516c5b`, `#4e6858`, `#4d6756`) and darken placeholders (`#595d5a`) into semantic palette tokens so all body and label text clears WCAG AA `>= 4.5:1`.]

- [1440, 1280, 1024, 768, 390] [SEO / Routing & Metadata] `/robots.txt` falls back to `index.html` causing Lighthouse `seo: 91` (`40 errors found`), `index.html` lacks Twitter card meta tags, `public/favicon.svg` is a leftover template file, and unknown paths have no 404 fallback view. [Add `public/robots.txt`, Twitter summary_large_image tags in `index.html`, a branded React 404 fallback + `public/404.html`, and delete unused `public/favicon.svg`.]

- [Codebase] [Cleanup & Organization] Unused files (`src/components/hero/HeroArt.tsx`, `src/components/hero/TractorScene.tsx`, `src/assets/placeholders/README.md`, `qa/debug-scroll.mjs`, `tailwind.config.js`, `postcss.config.js`), unused deps (`@fontsource/barlow-condensed`, `@gsap/react`, unused Tailwind/PostCSS stack), unused exports (`RevealLines`, `RevealWords`), dead `--tilt-x`/`--tilt-y` pointer listener in `App.tsx`, 25 unused CSS variables in `tokens.css`, and oversized `SiteSections.tsx` (`791` lines) / `App.tsx` (`355` lines). [Delete all verified unused files/deps/variables, replace `@tailwind` with an explicit compact CSS reset, refactor `SiteSections.tsx` and `App.tsx` into modular components and hooks with `@/` path aliases, and pass ESLint, Prettier, and `tsc --noEmit` cleanly.]


# Final Pre-Submission Audit — Post-Fix Verification Pass (Round 6)

Verified on production build (`npm run build` + `vite preview --port preview port --strictPort`) across `1440×900`, `1280×720`, `1024×768`, `768×1024`, and `390×844` plus mobile/desktop Lighthouse, keyboard Tab/Esc, quote form validation, reduced-motion, and `/unknown-route` 404 fallback. **Zero visual, layout, contrast, overflow, console, or behavioral issues remain.**
