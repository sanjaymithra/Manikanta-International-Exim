import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from '@/animation/motion';
import { site } from '@/content/site';

gsap.registerPlugin(ScrollTrigger);

export function ProcessSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const steps = section ? gsap.utils.toArray<HTMLElement>(section.querySelectorAll('.process-step')) : [];
    const counter = section?.querySelector<HTMLElement>('.process-counter');
    const cueLabel = section?.querySelector<HTMLElement>('.process-scroll-cue-text');
    const cueBadge = section?.querySelector<HTMLElement>('.process-scroll-cue');
    if (!section || !counter || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      steps.forEach((step) => step.classList.add('is-revealed'));
      return;
    }

    let active = 0;
    const context = gsap.context(() => {
      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: section.querySelector('.process-scroll'),
          start: 'top top',
          end: 'bottom bottom',
          scrub: motion.scroll.processScrub,
          pin: section.querySelector('.process-stage'),
          anticipatePin: 1,
          refreshPriority: 1,
          onUpdate: (trigger) => {
            const next = Math.min(steps.length - 1, Math.floor(trigger.progress * steps.length));
            if (next !== active) {
              active = next;
              steps.forEach((step, index) => {
                step.classList.toggle('is-active', index === next);
                step.classList.toggle('is-revealed', index <= next);
              });
              counter.textContent = `0${next + 1}`;
              const allRevealed = next === steps.length - 1;
              if (cueLabel) cueLabel.textContent = allRevealed ? site.process.scrollCueDone : site.process.scrollCue;
              cueBadge?.classList.toggle('is-done', allRevealed);
            }
          },
        },
      });
      timeline.to(counter, { opacity: 1, duration: 1 }, 0);
    }, section);

    return () => context.revert();
  }, []);

  return (
    <section id="process" ref={sectionRef} className="process-section" aria-labelledby="process-title">
      <div className="process-scroll">
        <div className="process-stage">
          <div className="process-intro">
            <p className="section-kicker">
              <span className="section-number">{site.process.number}</span>
              <span>/</span>
              {site.process.eyebrow}
            </p>
            <h2 id="process-title">{site.process.heading}</h2>
            <p>{site.process.intro}</p>
            <div className="process-meta-row">
              <div className="process-counter-wrap" aria-hidden="true">
                <span className="process-counter">01</span>
                <span className="process-counter-total">/ 0{site.process.steps.length}</span>
              </div>
              <div className="process-scroll-cue" aria-live="polite">
                <span className="process-scroll-cue-text">{site.process.scrollCue}</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                  <path d="M12 4v15m-5-5 5 5 5-5" />
                </svg>
              </div>
            </div>
          </div>
          <div className="process-visual">
            <div className="process-steps">
              {site.process.steps.map((step, index) => (
                <article
                  className={`process-step${index === 0 ? ' is-active is-revealed' : ''}`}
                  key={step.title}
                >
                  <span className="process-node" aria-hidden="true">
                    0{index + 1}
                  </span>
                  <div className="process-step-copy">
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                  </div>
                  <span className="process-step-badge" aria-hidden="true">
                    Scroll to reveal
                  </span>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
