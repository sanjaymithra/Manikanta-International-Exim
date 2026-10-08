import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { motion } from '@/animation/motion';
import { site } from '@/content/site';

export function ProductMarquee() {
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const tween = gsap.to(track, { xPercent: -50, duration: motion.duration.marquee, ease: 'none', repeat: -1 }).progress(0.5);
    const onVelocity = (event: Event) => {
      const velocity = (event as CustomEvent<{ velocity: number }>).detail.velocity;
      const magnitude = Math.min(2.7, 1 + Math.abs(velocity) * 0.24);
      tween.timeScale(velocity < -0.025 ? -magnitude : magnitude);
    };
    window.addEventListener('mie-scroll-velocity', onVelocity);
    return () => {
      window.removeEventListener('mie-scroll-velocity', onVelocity);
      tween.kill();
    };
  }, []);

  const names = site.productList.map((product) => product.name);
  const loop = [...names, ...names];

  return (
    <div className="marquee">
      <p className="sr-only">Product range: {names.join(', ')}</p>
      <div className="marquee-track" ref={trackRef} aria-hidden="true">
        {loop.map((name, index) => (
          <span className="marquee-item" key={`${name}-${index}`}>
            {name}
          </span>
        ))}
      </div>
    </div>
  );
}
