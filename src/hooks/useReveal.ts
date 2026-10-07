import { useEffect, useRef, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from '@/animation/motion';

gsap.registerPlugin(ScrollTrigger);

export type RevealKind = 'line' | 'word' | 'character';

export function useReveal<T extends HTMLElement>(kind: RevealKind): RefObject<T> {
  const root = useRef<T>(null);

  useEffect(() => {
    const element = root.current;
    if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const targets = element.querySelectorAll<HTMLElement>('[data-reveal-item]');
    if (!targets.length) return;

    const stagger = kind === 'line' ? motion.stagger.line : kind === 'word' ? motion.stagger.word : motion.stagger.character;

    const context = gsap.context(() => {
      gsap.fromTo(
        targets,
        {
          yPercent: 108,
          rotateX: kind === 'character' ? -18 : -7,
          opacity: 0.35,
          transformOrigin: '50% 100%',
        },
        {
          yPercent: 0,
          rotateX: 0,
          opacity: 1,
          duration: motion.duration.reveal,
          stagger,
          ease: motion.ease.reveal,
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: element,
            start: motion.viewport.revealStart,
            once: true,
          },
        },
      );
    }, element);

    return () => context.revert();
  }, [kind]);

  return root;
}
