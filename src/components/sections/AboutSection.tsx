import { useLayoutEffect, useRef, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from '@/animation/motion';
import { site } from '@/content/site';

gsap.registerPlugin(ScrollTrigger);

function PrincipleIcon({ index }: { index: number }) {
  const paths = [
    <>
      <path d="M4 19c7-1 11-5 13-13 4 6 3 12-2 15-4 2-8 1-11-2Z" />
      <path d="M5 20c4-4 7-7 12-10" />
    </>,
    <>
      <path d="M12 3 20 7v5c0 5-3.4 8-8 10-4.6-2-8-5-8-10V7l8-4Z" />
      <path d="m8.5 12 2.2 2.2 4.8-5" />
    </>,
    <>
      <path d="M3 17h18l-2 3H6l-3-3Z" />
      <path d="M7 16V8h10v8M9 8V5h6v3M12 5V3" />
      <path d="M5 13h14" />
    </>,
  ];
  return (
    <svg
      className="principle-symbol"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[index]}
    </svg>
  );
}

function useAboutMotion(root: RefObject<HTMLElement>) {
  useLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const words = gsap.utils.toArray<HTMLElement>(element.querySelectorAll('.scrub-word'));
    const counters = gsap.utils.toArray<HTMLElement>(element.querySelectorAll('[data-count]'));
    if (reduced) {
      gsap.set(words, { opacity: 1 });
      counters.forEach((counter) => {
        counter.textContent = `${counter.dataset.count}${counter.dataset.suffix ?? ''}`;
      });
      return;
    }

    const context = gsap.context(() => {
      gsap.fromTo(
        words,
        { opacity: motion.scrub.startOpacity },
        {
          opacity: 1,
          stagger: motion.stagger.scrubWord,
          ease: motion.easeSettings.scrub,
          scrollTrigger: { trigger: '.scrub-copy', start: motion.scroll.scrubStart, end: motion.scroll.scrubEnd, scrub: 0.85 },
        },
      );
      counters.forEach((counter) => {
        const value = Number(counter.dataset.count ?? 0);
        const suffix = counter.dataset.suffix ?? '';
        const state = { value: 0 };
        counter.textContent = `0${suffix}`;
        ScrollTrigger.create({
          trigger: counter,
          start: motion.scroll.counterStart,
          once: true,
          onEnter: () =>
            gsap.to(state, {
              value,
              duration: motion.duration.counter,
              ease: motion.ease.count,
              onUpdate: () => {
                counter.textContent = `${Math.round(state.value)}${suffix}`;
              },
            }),
        });
      });
    }, element);
    return () => context.revert();
  }, [root]);
}

export function AboutSection() {
  const sectionRef = useRef<HTMLElement>(null);
  useAboutMotion(sectionRef);
  const words = site.about.scrubParagraph.split(/\s+/);

  return (
    <section id="about" ref={sectionRef} className="section about-section" aria-labelledby="about-title">
      <div className="about-watermark" aria-hidden="true">
        <img src="/logo-mie-transparent.webp" width={160} height={160} loading="lazy" decoding="async" alt="" />
      </div>
      <div className="section-inner">
        <div className="about-topline">
          <div className="section-heading" data-reveal>
            <div className="section-heading-copy">
              <p className="section-kicker">
                <span className="section-number">{site.about.number}</span>
                <span>/</span>
                {site.about.eyebrow}
              </p>
              <h2 id="about-title" className="kinetic-heading">
                {site.about.heading}
              </h2>
            </div>
            <p>{site.about.paragraph}</p>
          </div>
          <p className="scrub-copy">
            <span className="sr-only">{site.about.scrubParagraph}</span>
            {words.map((word, index) => (
              <span className="scrub-word" aria-hidden="true" key={`${word}-${index}`}>
                {word}
                {index < words.length - 1 ? ' ' : ''}
              </span>
            ))}
          </p>
        </div>

        <div className="principle-grid">
          {site.about.principles.map((principle, index) => (
            <article className="principle-card" data-reveal key={principle.title}>
              <span className="principle-index">0{index + 1} / 03</span>
              <PrincipleIcon index={index} />
              <h3>{principle.title}</h3>
              <p>{principle.text}</p>
            </article>
          ))}
        </div>

        <div className="counter-row" aria-label={site.ui.counterRegion}>
          {site.about.counters.map((counter, index) => (
            <div className="counter-item" key={`${counter.value}-${index}`}>
              <strong className="counter-value" data-count={counter.value} data-suffix={counter.suffix}>
                {counter.value}
                {counter.suffix}
              </strong>
              <span className="counter-label">{counter.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
