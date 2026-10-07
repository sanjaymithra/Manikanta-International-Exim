import { useEffect, type ReactNode } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from '@/animation/motion';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

type SmoothScrollProviderProps = { children: ReactNode };

const expoOut = (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t));

export function SmoothScrollProvider({ children }: SmoothScrollProviderProps) {
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const lenis = new Lenis({
      lerp: 0.11,
      wheelMultiplier: 1,
      touchMultiplier: 1.15,
      smoothWheel: true,
      anchors: false,
      autoRaf: false,
    });
    const onScroll = () => {
      ScrollTrigger.update();
    };
    const onScrollTo = (event: Event) => {
      const detail = (event as CustomEvent<{ selector: string }>).detail;
      if (detail.selector === '#top') {
        lenis.scrollTo(0, { duration: motion.duration.anchorScroll, easing: expoOut, lock: false });
        return;
      }
      const target = document.querySelector(detail.selector);
      if (target) lenis.scrollTo(target, { offset: 0, duration: motion.duration.anchorScroll, easing: expoOut, lock: false });
    };
    const tick = (time: number) => lenis.raf(time * 1000);

    lenis.on('scroll', onScroll);
    window.addEventListener('mie-scroll-to', onScrollTo);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.off('scroll', onScroll);
      lenis.destroy();
      window.removeEventListener('mie-scroll-to', onScrollTo);
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    };
  }, []);

  return children;
}
