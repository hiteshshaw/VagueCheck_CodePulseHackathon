import { useEffect, useRef } from 'react';

export function TechfestCursor() {
  const reticleRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const fine = window.matchMedia('(pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!fine || reduced) return;

    const reticle = reticleRef.current;
    const dot = dotRef.current;
    if (!reticle || !dot) return;

    let tx = -100;
    let ty = -100;
    let rx = -100;
    let ry = -100;
    let visible = false;
    let hoveringInteractive = false;
    let pressed = false;
    let rafId = 0;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      tx = e.clientX;
      ty = e.clientY;
      if (!visible) {
        rx = tx;
        ry = ty;
        visible = true;
      }
      const target = e.target as HTMLElement | null;
      hoveringInteractive = !!target?.closest(
        'button, a, [role="tab"], [role="menuitem"], [role="switch"]'
      );
    };

    const onDown = () => {
      pressed = true;
    };

    const onUp = () => {
      pressed = false;
    };

    const onLeave = () => {
      visible = false;
      pressed = false;
    };

    const tick = () => {
      rx += (tx - rx) * 0.18;
      ry += (ty - ry) * 0.18;

      const scale = pressed ? 0.84 : hoveringInteractive ? 1.32 : 1;
      reticle.style.opacity = visible ? '1' : '0';
      reticle.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%) scale(${scale})`;

      dot.style.opacity = visible ? '1' : '0';
      dot.style.transform = `translate3d(${tx}px, ${ty}px, 0) translate(-50%, -50%)`;

      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <>
      <div
        ref={reticleRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-50 h-10 w-10 text-[#084c3d] opacity-0 transition-[opacity] duration-200 dark:text-[#34d399]"
      >
        <svg
          viewBox="0 0 44 44"
          fill="none"
          className="animate-orbit-cw h-full w-full"
        >
          {/* Segmented circular arcs matching the HUD reticle */}
          <circle
            cx="22"
            cy="22"
            r="14"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="16 8 10 8 18 8 4 10"
          />
          {/* 4 outward precision crosshair ticks */}
          <line x1="22" y1="3" x2="22" y2="8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <line x1="36" y1="22" x2="41" y2="22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <line x1="22" y1="36" x2="22" y2="41" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <line x1="3" y1="22" x2="8" y2="22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
      <div
        ref={dotRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-50 h-1.5 w-1.5 rounded-full bg-[#084c3d] opacity-0 transition-opacity duration-150 dark:bg-[#34d399]"
      />
    </>
  );
}
