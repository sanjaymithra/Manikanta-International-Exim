# BRAVE reference notes

Reference inspected: [brave.niatindia.com](https://brave.niatindia.com/) on 17 December 2026. These notes describe observed techniques only; no reference copy, logo, or artwork is reused.

## Hero silhouette and motion

- The hero art is an inline SVG (`viewBox="0 0 1440 800"`), not a canvas or external image. A set of stacked, hand-authored paths draws the foreground hills and a dark silhouette. Dotted halftone SVG patterns add print texture; a mask fades the scene in from its top edge.
- Depth comes from distinct layers: distant clouds, a sun/rays layer, birds, colored mid-ground ridges, and a dark foreground path. CSS and SVG animate clouds horizontally (140–190 seconds), rays rotate (60 seconds), birds cross the scene (58 seconds), wings flap (0.5 seconds), and the small summit flag morphs (1.6 seconds). A walker advances along an SVG path with SVG `animateMotion`; its pace and start position are recalculated to fit the viewport.
- The background is a warm gradient with a radial sun glow, rather than a particle canvas. A separate pointer-following glow is enabled on fine pointers. The viewport-specific SVG `viewBox` is recomputed on resize.

## Headline, rotating words, and reveal timing

- The main headline is set in two authored lines. The second has a hand-drawn underline whose stroke draws over 1.4 seconds after a 0.7-second delay, with `cubic-bezier(.6,.1,.2,1)`.
- Most section reveals are IntersectionObserver-triggered at roughly 18% visible, with a small negative bottom root margin. Basic reveal elements move up 34px and fade in over 0.8 seconds using `cubic-bezier(.2,.7,.2,1)`; delay utility classes increment by 0.1 seconds.
- The observed split headline is actually a word mask: each word's inner span starts at `translateY(105%)` and rises over 0.9 seconds with `cubic-bezier(.2,.8,.2,1)`. The user brief requested richer per-character/word movement, which this implementation will build independently.
- The rotating verb uses a clipped vertical list. The container width animates for 0.45 seconds; the list shifts by 1.3em using `cubic-bezier(.6,0,.3,1)`. Words advance every 2 seconds, after fonts load and on resize the slot width is recalculated.

## Scrolling, pinned stories, and navigation

- The page uses CSS `scroll-behavior:smooth` and scroll padding; no Lenis or other smooth-scroll library was found in the inspected source.
- One long section is 460vh tall with a `position:sticky; top:0; height:100svh` stage. A scroll-derived progress value draws an SVG route, moves a marker along it, highlights five route nodes, swaps five story panels, and changes the pinned background. This is scroll-scrubbed JavaScript, not a library timeline.
- Other motion is mostly entrance-triggered. Counter digits use `requestAnimationFrame` with a 1.2-second ease-out cubic count-up when their stats row enters the observer.
- A fixed 3px accent progress bar tracks page scroll. The nav starts transparent, gains a solid background after 8px, stays below the fixed announcement ribbon, and switches to a compact mobile menu below 1020px. The inspected source did not show section-based active-link highlighting or a shrink transform.

## Cards, countdown, mock report, and FAQ

- The eight role controls are selectable buttons laid out as tabs. Clicking or keyboard navigation updates one adjacent detail panel. The old panel content is replaced; new content fades/lifts in over 0.5 seconds, checklist items slide in over 0.5 seconds with 0.08-second stagger, and icon strokes draw over 1.1 seconds. Cards lift 3px on hover; principle cards lift 6px and rotate slightly.
- The countdown is date-driven and updates once per second. The values themselves are plain text; no digit flip animation was observed.
- The report mock card is a paper/notebook composition with ruled lines, staggered handwritten rows, drawn check marks, a delayed stamp pop (2.4 seconds), and evidence cards dropping in at 2.9 and 3.3 seconds.
- FAQ entries use native `<details>/<summary>`, with a 0.3-second plus-to-cross icon rotation. The browser handles disclosure and keyboard behavior; answer-height interpolation was not present in the inspected CSS.

## Announcement, palette, type, and layout

- The announcement is fixed at the top, 42px high (40px on narrow phones), with a red fill and simple hover color transition. The nav sits immediately below it.
- Palette in the source CSS: ink `#111`, raised ink `#1a1918`, cream `#F4F1EC`, paper `#EFE6D6`, brick red `#BF3A2B`, orange `#EE9E27`, plus muted warm gray. The design alternates full-width bands and uses numbered chips, large open margins, and rounded panels.
- Fonts are Google-hosted Anton for display, Inter for interface/body text, and Caveat for the report handwriting. Display headings are uppercase and use `clamp()` from about 40px to 84px; the hero title ranges from 50px to 104px. Body is 16px/1.6; ledes are 17–20px. Main content is capped at 1200px with gutters around 5vw.
- Other observed timing: button hover 0.2s; nav background 0.3s; mobile menu icon 0.25s; floating CTA entrance 0.45s; marquee 32 seconds (40 seconds for the larger version); FAQ icon 0.3s. Reduced motion collapses CSS animation and transition durations and disables JS-driven motion loops.
