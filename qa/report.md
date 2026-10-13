# Visual & Behavioral QA Report

**Target:** `the dev server (port 5173)`  
**Viewports tested:** `1440×900`, `1280×720`, `768×1024`, `390×844`  
**Status:** Passed on final verification after Round 4 design & visual QA pass (zero remaining issues)

## Automated Checks (Latest Pass)
- **Production build (`npm run build`):** Exited with code `0` (`tsc -b && vite build`, `812ms`).
- **Console errors / warnings / page errors:** `0` across all 4 viewports.
- **Horizontal overflow (`document.scrollWidth > innerWidth`):** `0` across all scroll steps (`41` at `1440`, `38` at `1280`, `38` at `768`, `37` at `390`) and mobile horizontal catalog gallery steps (`7` at `768` and `7` at `390`).
- **Fonts & imagery:** `Bricolage Grotesque Variable` (`--font-display`) and `DM Sans Variable` (`--font-sans`) bundled and loaded (`fontsLoaded: true`); all images loaded (`imagesFailed: 0`, `heroBgLoaded: true`).
- **Scroll & ScrollTrigger stability:**
  - Zero scroll jitter on `+300 / -300` wheel reversals (`directionChanges` / `pinnedScrollChecks`: `behavior: 0`).
  - Pinned/sticky sections (`.catalog-stage`, `.process-stage`) release cleanly at page bottom (`fixed: false`).
  - Zero layout shift after resize-triggered `ScrollTrigger.refresh()` (`scrollHeightDelta: 0`, `scrollYDelta` within `[-2, -1]` px).
  - Full scroll-back pass verified zero reveal animations resetting (`hiddenReveals: 0`).
  - Footer `MIE` left-to-right color sweep reaches `footerWordmarkClipPath: "inset(0px 0% 0px 0px)"` cleanly at page bottom on all 4 viewports.
- **Interactive controls:** Searchable product dropdown (`dropdown-open.png`), product detail modal (`Premium Teja Dry Red Chilli`), FAQ accordion (`opened: true`, `closed: true`), and mobile menu drawer (`menu-open.png`) all verified working cleanly.

## Summary of Design & QA Fixes Completed

### Rounds 1–3 (Baseline Layout, Behavior & Typography)
- Fixed font family resolution (`DM Sans Variable`), centered `.footer-wordmark span` left-to-right `clipPath` sweep ending at `bottom bottom`, removed grid collision in `.why-stack` / `.sample-enquiry`, added intro paragraph top margins, moved `.catalog-heading` into pinned `.catalog-stage`, compacted `1280×720` catalog sizing, refined `.route-map` framing onto South Asia / Bay of Bengal, fixed `.process-node` masking and mobile counter placement, and tuned counter settle duration.

### Round 4 (Design Refinement & Post-Redesign Polish)
1. **Diverse farm-produce hero backdrop & identity headline** — Replaced [public/hero-bg.jpg](public/hero-bg.jpg) with a coastal Andhra farm-produce harvest overlooking a container ship, updated the hero `<h1>` in [src/content/site.ts](src/content/site.ts) and [src/components/hero/Hero.tsx](src/components/hero/Hero.tsx) to **Manikanta International Exim**, and removed the redundant badge pill above the heading.
2. **Hero-only glassmorphism & richer below-the-fold palette** — Kept frosted glassmorphism (`backdrop-filter: blur(...)`) exclusively on the hero landing (`.hero-glass-card`, `.hero .button-outline`, `.hero-scroll-label`) in [src/styles/global.css](src/styles/global.css), paired with matte tactile surfaces and alternating warm oat-linen, lavender, sage mist, sand, botanical sage, and deep forest section grounds.
3. **Interactive scroll-animated Closing & Footer sections** — Added a scroll-scrub scale/rise transition on `.closing-inner` in [src/components/sections/SiteSections.tsx](src/components/sections/SiteSections.tsx), added `.footer-nav` quick-jump links in `.footer-top`, and verified the centered left-to-right gradient fill sweep over the outlined `MIE` footer wordmark.
4. **Searchable product selector & display typography** — Bundled `@fontsource-variable/bricolage-grotesque` in [src/main.tsx](src/main.tsx) and `--font-display` in [src/styles/tokens.css](src/styles/tokens.css), with a searchable multi-select dropdown for **Products of interest** in the enquiry form.
5. **Mobile hero scroll-cue spacing** — Adjusted `.hero-scroll-line` to `bottom: 3.45rem; height: 1.15rem;` under `780px` so it clears the `SCROLL TO EXPLORE` pill cleanly at `768×1024` and `390×844`.

## Decisions Remaining for User
- **Logo medallion styling:** `/logo-mie-transparent.png` displays inside a circular medallion badge; swap in an alpha-cutout mark if you ever prefer the emblem without its circular backing.
- **Trade route illustration:** The Guntur–Visakhapatnam graphic remains an illustrative editorial SVG; let me know if you want to customize additional product route cards later.
