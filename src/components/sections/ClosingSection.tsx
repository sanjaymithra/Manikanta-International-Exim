import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { site } from '@/content/site';

gsap.registerPlugin(ScrollTrigger);

export function ClosingSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const inner = section?.querySelector<HTMLElement>('.closing-inner');
    if (!section || !inner || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const tween = gsap.fromTo(
      inner,
      { scale: 0.94, y: 24 },
      {
        scale: 1,
        y: 0,
        ease: 'none',
        scrollTrigger: { trigger: section, start: 'top 90%', end: 'center center', scrub: true },
      },
    );
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, []);

  return (
    <section ref={sectionRef} className="closing-section" aria-labelledby="closing-title">
      <div className="closing-inner" data-reveal>
        <p className="section-kicker">
          <span>{site.name}</span>
        </p>
        <h2 id="closing-title">{site.closing.heading}</h2>
        <a className="button" data-magnetic href="#enquiry">
          {site.closing.cta}
          <span aria-hidden="true">↗</span>
        </a>
      </div>
    </section>
  );
}
