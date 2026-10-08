import { useEffect, useRef, useState } from 'react';
import { site } from '@/content/site';

export function Preloader() {
  const [done, setDone] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const valueRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (done) return;
    let active = true;
    let completed = 0;
    let ready = false;
    let lastDisplayed = 0;
    let frame = 0;
    const minimumDuration = 1250;
    const startedAt = performance.now();
    const resources = ['/logo-mie-transparent.webp', '/hero-bg.webp'];

    const markComplete = () => {
      if (active) completed += 1;
    };

    const imagesReady = resources.map(
      (source) =>
        new Promise<void>((resolve) => {
          const image = new Image();
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            markComplete();
            resolve();
          };
          image.onload = finish;
          image.onerror = finish;
          image.src = source;
          if (image.complete && image.naturalWidth > 0) queueMicrotask(finish);
        }),
    );

    const fontsReady = document.fonts.ready.then(markComplete, markComplete);
    const hardTimeout = window.setTimeout(() => {
      ready = true;
    }, 2800);
    Promise.all([...imagesReady, fontsReady]).then(() => {
      ready = true;
    });

    const tick = (now: number) => {
      if (!active) return;
      const elapsed = now - startedAt;
      const linearRatio = Math.min(1, elapsed / minimumDuration);
      const easedRatio = 1 - Math.pow(1 - linearRatio, 2);
      const timedProgress = Math.min(98, Math.floor(easedRatio * 98));
      const readyProgress = Math.round((completed / (resources.length + 1)) * 100);
      const nextProgress = Math.min(timedProgress, readyProgress);
      if (nextProgress > lastDisplayed) {
        lastDisplayed = nextProgress;
        if (valueRef.current) valueRef.current.textContent = String(nextProgress);
      }
      if (ready && elapsed >= minimumDuration) {
        if (valueRef.current) valueRef.current.textContent = '100';
        setDone(true);
        window.dispatchEvent(new CustomEvent('mie-preloader-done'));
        return;
      }
      frame = window.requestAnimationFrame(tick);
    };

    frame = window.requestAnimationFrame(tick);
    return () => {
      active = false;
      window.clearTimeout(hardTimeout);
      window.cancelAnimationFrame(frame);
    };
  }, [done]);

  return (
    <div className={`preloader${done ? ' is-done' : ''}`} aria-hidden={done}>
      <div className="preloader-progress" aria-hidden="true">
        <strong ref={valueRef} className="preloader-progress-value">
          {done ? 100 : 0}
        </strong>
        <span>%</span>
      </div>
      <div className="preloader-core">
        <img className="preloader-logo" src="/logo-mie-transparent.webp" width={96} height={96} alt="" />
        <svg className="loader-orbit" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="40" pathLength="1" />
        </svg>
        <span className="preloader-label">
          {site.shortName} · {site.ui.loaderLabel}
        </span>
      </div>
    </div>
  );
}
