import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { motion } from '@/animation/motion';
import { site } from '@/content/site';

export function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const answerRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    answerRefs.current.forEach((answer, index) => {
      if (!answer) return;
      const open = index === openIndex;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        answer.style.height = open ? 'auto' : '0px';
        return;
      }
      gsap.killTweensOf(answer);
      if (open) {
        gsap.fromTo(
          answer,
          { height: 0 },
          {
            height: answer.scrollHeight,
            duration: motion.duration.accordion,
            ease: motion.ease.reveal,
            onComplete: () => {
              answer.style.height = 'auto';
            },
          },
        );
      } else if (answer.style.height === 'auto') {
        gsap.fromTo(
          answer,
          { height: answer.scrollHeight },
          { height: 0, duration: motion.duration.accordion, ease: motion.ease.reveal },
        );
      } else {
        gsap.to(answer, { height: 0, duration: motion.duration.accordion, ease: motion.ease.reveal });
      }
    });
  }, [openIndex]);

  return (
    <section id="faq" className="section faq-section" aria-labelledby="faq-title">
      <div className="section-inner faq-layout">
        <div className="faq-intro" data-reveal>
          <p className="section-kicker">
            <span className="section-number">{site.faq.number}</span>
            <span>/</span>
            {site.faq.eyebrow}
          </p>
          <h2 id="faq-title">{site.faq.heading}</h2>
          <p>{site.faq.intro}</p>
          <a className="button button-outline button-small faq-cta" data-magnetic href="#enquiry">
            {site.faq.cta}
            <span aria-hidden="true">↗</span>
          </a>
        </div>
        <div className="faq-list">
          {site.faq.items.map((item, index) => {
            const expanded = openIndex === index;
            const panelId = `faq-answer-${index + 1}`;
            return (
              <article className="faq-item" key={item.question}>
                <h3 className="faq-question-heading">
                  <button
                    className="faq-question"
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex(expanded ? null : index)}
                  >
                    <span>{item.question}</span>
                    <span className="faq-plus" aria-hidden="true" />
                  </button>
                </h3>
                <div
                  className="faq-answer"
                  id={panelId}
                  aria-hidden={!expanded}
                  ref={(element) => {
                    answerRefs.current[index] = element;
                  }}
                >
                  <div className="faq-answer-inner">{item.answer}</div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
