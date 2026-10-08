import { useEffect, useRef, type RefObject } from 'react';
import { motion } from '@/animation/motion';

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
};

export function AmbientCanvas({ cursor }: { cursor: RefObject<{ x: number; y: number; active: boolean }> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const hero = canvas?.closest('.hero');
    const context = canvas?.getContext('2d', { alpha: true });
    if (!canvas || !hero || !context) return;

    const glowLayer = document.createElement('canvas');
    const glowCtx = glowLayer.getContext('2d');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let frame = 0;
    let visible = false;
    let last = 0;
    let particles: Particle[] = [];

    const draw = (time: number, stationary = false) => {
      context.clearRect(0, 0, width, height);
      if (glowLayer.width > 0 && glowLayer.height > 0) {
        context.drawImage(glowLayer, 0, 0, width, height);
      }

      const elapsed = last ? Math.min(34, time - last) : 16;
      last = time;
      particles.forEach((particle) => {
        if (!stationary && !reduced) {
          particle.phase += elapsed * 0.0006;
          particle.x += (particle.vx + Math.sin(particle.phase) * 0.035) * elapsed;
          particle.y += particle.vy * elapsed;
          const pointer = cursor.current;
          if (pointer?.active) {
            const dx = particle.x - pointer.x;
            const dy = particle.y - pointer.y;
            const distance = Math.hypot(dx, dy);
            if (distance < motion.canvas.repulsionRadius && distance > 0) {
              const force = (1 - distance / motion.canvas.repulsionRadius) * 0.055 * elapsed;
              particle.x += (dx / distance) * force;
              particle.y += (dy / distance) * force;
            }
          }
          if (particle.y < -5) {
            particle.y = height + 5;
            particle.x = Math.random() * width;
          }
          if (particle.x < -5) particle.x = width + 5;
          if (particle.x > width + 5) particle.x = -5;
        }
        context.beginPath();
        context.fillStyle = `rgba(255,255,255,${particle.alpha})`;
        context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        context.fill();
      });
    };

    const resize = () => {
      const rect = hero.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, motion.canvas.maxDpr);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);

      glowLayer.width = Math.max(1, Math.floor(width));
      glowLayer.height = Math.max(1, Math.floor(height));
      if (glowCtx && width > 0 && height > 0) {
        const sunX = width * 0.24;
        const sunY = height * 0.35;
        const glow = glowCtx.createRadialGradient(sunX, sunY, 0, sunX, sunY, Math.max(width, height) * 0.48);
        glow.addColorStop(0, 'rgba(255,253,247,0.3)');
        glow.addColorStop(0.45, 'rgba(229,225,244,0.12)');
        glow.addColorStop(1, 'rgba(229,225,244,0)');
        glowCtx.clearRect(0, 0, width, height);
        glowCtx.fillStyle = glow;
        glowCtx.fillRect(0, 0, width, height);
      }

      const count = Math.min(
        motion.canvas.maxParticles,
        Math.max(motion.canvas.minParticles, Math.round(width / motion.canvas.particlesPerTenPixels)),
      );
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.12,
        vy: -0.08 - Math.random() * 0.2,
        radius: 0.55 + Math.random() * 1.6,
        alpha: 0.14 + Math.random() * 0.38,
        phase: Math.random() * Math.PI * 2,
      }));
      draw(0, true);
    };

    const tick = (time: number) => {
      if (!visible || document.hidden) {
        frame = 0;
        return;
      }
      draw(time);
      frame = window.requestAnimationFrame(tick);
    };
    const start = () => {
      if (!visible || document.hidden || frame || reduced) return;
      last = 0;
      frame = window.requestAnimationFrame(tick);
    };
    const stop = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) start();
        else stop();
      },
      { threshold: 0.02 },
    );
    const onVisibility = () => (document.hidden ? stop() : start());

    resize();
    observer.observe(hero);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('resize', resize, { passive: true });
    if (reduced) draw(0, true);

    return () => {
      stop();
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', resize);
    };
  }, [cursor]);

  return <canvas ref={canvasRef} className="hero-canvas" aria-hidden="true" />;
}
