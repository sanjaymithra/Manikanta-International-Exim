import { useEffect, useLayoutEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from '@/animation/motion';

gsap.registerPlugin(ScrollTrigger);

export function useBodyMotion(enabled = true) {
  useLayoutEffect(() => {
    if (!enabled) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const targets = gsap.utils.toArray<HTMLElement>('[data-reveal]');
    const progress = document.querySelector<HTMLElement>('.scroll-progress span');
    const navRoute = document.querySelector<HTMLElement>('.nav-route');

    if (reduced) {
      gsap.set(targets, { autoAlpha: 1, y: 0, scale: 1, clearProps: 'all' });
      if (progress) gsap.set(progress, { scaleX: 0 });
      return;
    }

    const context = gsap.context(() => {
      targets.forEach((element) => {
        gsap.fromTo(
          element,
          { autoAlpha: 0, y: motion.reveal.y, scale: motion.reveal.scale },
          {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            duration: motion.duration.reveal,
            ease: motion.ease.reveal,
            clearProps: 'opacity,transform,visibility',
            scrollTrigger: { trigger: element, start: motion.viewport.revealStart, once: true },
          },
        );
      });
      if (progress) {
        ScrollTrigger.create({ onUpdate: (trigger) => gsap.set(progress, { scaleX: trigger.progress }) });
      }
    });

    let refreshTimer = 0;
    let refreshFrame = 0;
    const scheduleRefresh = () => {
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        refreshFrame = window.requestAnimationFrame(() => ScrollTrigger.refresh());
      }, 160);
    };
    window.addEventListener('load', scheduleRefresh);
    window.addEventListener('mie-preloader-done', scheduleRefresh);
    document.addEventListener('load', scheduleRefresh, true);
    document.addEventListener('error', scheduleRefresh, true);
    document.fonts.ready.then(scheduleRefresh, scheduleRefresh);

    const onAnchorClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      const anchor = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href^="#"]') : null;
      if (!anchor) return;
      const selector = anchor.getAttribute('href');
      if (!selector || selector === '#') return;
      const target = document.querySelector(selector);
      if (!target) return;
      event.preventDefault();
      window.history.replaceState(null, '', selector);
      if (navRoute) {
        gsap.killTweensOf(navRoute);
        gsap.fromTo(
          navRoute,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: motion.duration.routeFlash,
            ease: motion.ease.reveal,
            onComplete: () => {
              gsap.to(navRoute, { scaleX: 0, duration: motion.duration.routeFlashOut, ease: motion.ease.settle });
            },
          },
        );
      }
      window.dispatchEvent(new CustomEvent('mie-scroll-to', { detail: { selector } }));
    };
    document.addEventListener('click', onAnchorClick);

    const magnetic = gsap.utils.toArray<HTMLElement>('[data-magnetic]');
    const magnetCleanup = magnetic.map((element) => {
      let bounds: DOMRect | null = null;
      const enter = () => {
        bounds = element.getBoundingClientRect();
      };
      const move = (event: PointerEvent) => {
        if (!bounds) return;
        const x = (event.clientX - bounds.left - bounds.width / 2) * motion.magnetic.strength;
        const y = (event.clientY - bounds.top - bounds.height / 2) * motion.magnetic.strength;
        gsap.to(element, { x, y, duration: motion.duration.magnetic, ease: motion.ease.settle, overwrite: true });
      };
      const leave = () => {
        bounds = null;
        gsap.to(element, { x: 0, y: 0, duration: motion.duration.magnetic, ease: motion.ease.settle, overwrite: true });
      };
      element.addEventListener('pointerenter', enter, { passive: true });
      element.addEventListener('pointermove', move, { passive: true });
      element.addEventListener('pointerleave', leave, { passive: true });
      return () => {
        element.removeEventListener('pointerenter', enter);
        element.removeEventListener('pointermove', move);
        element.removeEventListener('pointerleave', leave);
      };
    });

    return () => {
      context.revert();
      window.removeEventListener('load', scheduleRefresh);
      window.removeEventListener('mie-preloader-done', scheduleRefresh);
      document.removeEventListener('load', scheduleRefresh, true);
      document.removeEventListener('error', scheduleRefresh, true);
      window.clearTimeout(refreshTimer);
      window.cancelAnimationFrame(refreshFrame);
      document.removeEventListener('click', onAnchorClick);
      magnetCleanup.forEach((dispose) => dispose());
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    ScrollTrigger.refresh();
  }, [enabled]);
}
