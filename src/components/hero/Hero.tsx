import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from '@/animation/motion';
import { site } from '@/content/site';
import { RevealChars } from '@/components/text/Reveals';
import { AmbientCanvas } from '@/components/hero/AmbientCanvas';

gsap.registerPlugin(ScrollTrigger);

export function Hero() {
  const heroRef = useRef<HTMLElement>(null);
  const cursor = useRef({ x: 0, y: 0, active: false });

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const wipe = hero.querySelector<HTMLElement>('.intro-wipe');
    const bgMedia = hero.querySelector<HTMLElement>('.hero-art');
    const cleanup: Array<() => void> = [];

    if (!reduced && wipe) {
      gsap.fromTo(
        wipe,
        { scaleX: 1 },
        {
          scaleX: 0,
          duration: motion.duration.heroWipe,
          ease: motion.easeSettings.intro,
          transformOrigin: 'right center',
          onComplete: () => wipe.remove(),
        },
      );
      gsap.fromTo(
        '.hero-underline',
        { scaleX: 0 },
        { scaleX: 1, duration: motion.duration.heroUnderline, delay: motion.duration.heroWipe + 0.55, ease: 'power3.inOut' },
      );
    } else {
      wipe?.remove();
      gsap.set('.hero-underline', { scaleX: 1 });
    }

    if (!reduced && bgMedia) {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 781px) and (pointer: fine)', () => {
        const quickX = gsap.quickTo(bgMedia, 'x', { duration: motion.duration.parallax, ease: 'power3.out' });
        const quickY = gsap.quickTo(bgMedia, 'y', { duration: motion.duration.parallax, ease: 'power3.out' });
        const move = (event: PointerEvent) => {
          const bounds = hero.getBoundingClientRect();
          const dx = (event.clientX - bounds.left - bounds.width / 2) / bounds.width;
          const dy = (event.clientY - bounds.top - bounds.height / 2) / bounds.height;
          cursor.current = { x: event.clientX - bounds.left, y: event.clientY - bounds.top, active: true };
          quickX(dx * -18);
          quickY(dy * -12);
        };
        const leave = () => {
          cursor.current.active = false;
          quickX(0);
          quickY(0);
        };
        hero.addEventListener('pointermove', move, { passive: true });
        hero.addEventListener('pointerleave', leave, { passive: true });
        return () => {
          hero.removeEventListener('pointermove', move);
          hero.removeEventListener('pointerleave', leave);
        };
      });
      cleanup.push(() => mm.revert());

      const travel = gsap
        .timeline({
          scrollTrigger: {
            trigger: hero,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.9,
            invalidateOnRefresh: true,
          },
        })
        .to(bgMedia, { scale: 1.1, yPercent: -5, transformOrigin: '60% 50%', ease: 'none' }, 0);
      cleanup.push(() => travel.kill());
    }

    return () => cleanup.forEach((dispose) => dispose());
  }, []);

  return (
    <section id="top" ref={heroRef} className="hero" aria-labelledby="hero-title">
      <div className="hero-art" role="img" aria-label={site.hero.sceneLabel}>
        <img
          className="hero-bg-image"
          src="/hero-bg.webp"
          width={1344}
          height={756}
          {...({ fetchpriority: 'high' } as Record<string, string>)}
          decoding="sync"
          alt=""
        />
      </div>
      <AmbientCanvas cursor={cursor} />
      <div className="intro-wipe" aria-hidden="true" />
      <div className="hero-content">
        <div className="hero-glass-card">
          <p className="hero-eyebrow">{site.hero.eyebrow}</p>
          <h1 id="hero-title">
            {site.hero.headline.map((line) => (
              <RevealChars as="span" className="title-line" key={line}>
                {line}
              </RevealChars>
            ))}
          </h1>
          <p className="hero-deck">{site.hero.body}</p>
          <div className="hero-rotator">
            <span className="sr-only">
              {site.hero.rotatorLead} {site.hero.rotatingWords.join(' ')}
            </span>
            <span aria-hidden="true">{site.hero.rotatorLead}</span>
            <span className="rotator-slot" aria-hidden="true">
              <span className="rotator-track">
                {site.hero.rotatingWords.map((word) => (
                  <span key={word}>{word}</span>
                ))}
              </span>
            </span>
          </div>
          <div className="hero-underline" aria-hidden="true" />
          <div className="hero-actions">
            <a className="button" data-magnetic href="#enquiry">
              {site.hero.primaryCta}
              <span aria-hidden="true">↗</span>
            </a>
            <a
              className="button button-outline"
              data-magnetic
              href={site.contact.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
            >
              {site.hero.secondaryCta}
              <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </div>
      <a className="hero-scroll" href="#about" aria-label={site.hero.scrollCue}>
        <span className="hero-scroll-line" aria-hidden="true" />
        <span className="hero-scroll-label">{site.hero.scrollCue}</span>
      </a>
    </section>
  );
}
