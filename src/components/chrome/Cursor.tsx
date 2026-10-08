import { useEffect, useRef } from 'react';

export function Cursor() {
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cursor = cursorRef.current;
    if (
      !cursor ||
      !window.matchMedia('(pointer: fine)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    document.body.classList.add('has-custom-cursor');
    cursor.classList.add('is-ready');

    const move = (event: PointerEvent) => {
      cursor.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0) translate(-50%, -50%)`;
    };
    const over = (event: PointerEvent) => {
      if (document.body.classList.contains('modal-open')) return;
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-cursor]') : null;
      cursor.textContent = target?.dataset.cursor ?? '';
      cursor.classList.toggle('is-hover', Boolean(target));
    };
    const onModalState = (event: Event) => {
      const open = Boolean((event as CustomEvent<{ open: boolean }>).detail?.open);
      cursor.classList.toggle('is-suspended', open);
      if (open) {
        cursor.textContent = '';
        cursor.classList.remove('is-hover');
      }
    };

    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerover', over, { passive: true });
    window.addEventListener('mie-modal-state', onModalState);

    return () => {
      document.body.classList.remove('has-custom-cursor', 'modal-open');
      window.removeEventListener('pointermove', move);
      document.removeEventListener('pointerover', over);
      window.removeEventListener('mie-modal-state', onModalState);
    };
  }, []);

  return <div className="custom-cursor" ref={cursorRef} aria-hidden="true" />;
}
