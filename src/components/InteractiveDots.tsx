import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  alpha: number;
}

export function InteractiveDots() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let isDark = document.documentElement.classList.contains('dark');
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let particles: Particle[] = [];
    let ripples: Ripple[] = [];
    let pointer = { x: -9999, y: -9999, active: false };
    let rafId = 0;
    let frame = 0;

    const linkDist = 148;
    const cursorRadius = 210;

    const seedParticles = () => {
      const count = Math.max(42, Math.min(95, Math.floor((width * height) / 17500)));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.52,
        vy: (Math.random() - 0.5) * 0.52,
        r: 1.3 + Math.random() * 1.5,
        phase: Math.random() * Math.PI * 2,
      }));
    };

    const drawStatic = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = isDark ? 'rgba(52, 211, 153, 0.22)' : 'rgba(13, 110, 88, 0.18)';
      for (const p of particles) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedParticles();
      if (reducedMotion) drawStatic();
    };

    const step = () => {
      frame += 1;
      ctx.clearRect(0, 0, width, height);

      const accent = isDark ? [52, 211, 153] : [9, 92, 73];
      const gold = isDark ? [116, 224, 184] : [13, 122, 95];
      const base = isDark ? [127, 148, 139] : [45, 78, 67];

      // Cursor radial energy aura
      if (pointer.active) {
        const grad = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          0,
          pointer.x,
          pointer.y,
          cursorRadius
        );
        grad.addColorStop(
          0,
          `rgba(${accent[0]}, ${accent[1]}, ${accent[2]}, ${isDark ? 0.14 : 0.09})`
        );
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, cursorRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Click shockwave ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rip = ripples[i];
        rip.r += 5.5;
        rip.alpha *= 0.94;
        if (rip.alpha < 0.015) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(rip.x, rip.y, rip.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${accent[0]}, ${accent[1]}, ${accent[2]}, ${rip.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // Update particle motion
      for (const p of particles) {
        if (pointer.active) {
          const dx = pointer.x - p.x;
          const dy = pointer.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < cursorRadius && dist > 1) {
            const pull = (1 - dist / cursorRadius) * 0.025;
            p.vx += (dx / dist) * pull;
            p.vy += (dy / dist) * pull;
          }
        }

        // Gentle speed cap + damping
        const speed = Math.hypot(p.vx, p.vy);
        if (speed > 1.35) {
          p.vx = (p.vx / speed) * 1.35;
          p.vy = (p.vy / speed) * 1.35;
        }

        p.x += p.vx;
        p.y += p.vy;

        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;
        if (p.y < -20) p.y = height + 20;
        if (p.y > height + 20) p.y = -20;
      }

      // Constellation links between nearby particles
      ctx.lineWidth = 0.85;
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < linkDist) {
            const strength = 1 - d / linkDist;
            const nearCursor =
              pointer.active &&
              (Math.hypot(a.x - pointer.x, a.y - pointer.y) < cursorRadius ||
                Math.hypot(b.x - pointer.x, b.y - pointer.y) < cursorRadius);
            const col = nearCursor ? accent : base;
            const alpha = nearCursor
              ? strength * (isDark ? 0.42 : 0.45)
              : strength * (isDark ? 0.14 : 0.19);
            ctx.strokeStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }

        // Direct filament to cursor
        if (pointer.active) {
          const cd = Math.hypot(a.x - pointer.x, a.y - pointer.y);
          if (cd < cursorRadius * 0.85) {
            const s = 1 - cd / (cursorRadius * 0.85);
            ctx.strokeStyle = `rgba(${gold[0]}, ${gold[1]}, ${gold[2]}, ${(
              s * (isDark ? 0.34 : 0.25)
            ).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }
      }

      // Draw luminous nodes
      for (const p of particles) {
        const pulse = 0.78 + 0.22 * Math.sin(frame * 0.03 + p.phase);
        const cd = pointer.active ? Math.hypot(p.x - pointer.x, p.y - pointer.y) : Infinity;
        const boost = cd < cursorRadius ? 1 - cd / cursorRadius : 0;

        const r = p.r * pulse + boost * 1.6;
        const mixR = Math.round(base[0] + (accent[0] - base[0]) * Math.max(boost, 0.35));
        const mixG = Math.round(base[1] + (accent[1] - base[1]) * Math.max(boost, 0.35));
        const mixB = Math.round(base[2] + (accent[2] - base[2]) * Math.max(boost, 0.35));
        const alpha = (isDark ? 0.34 : 0.44) + boost * 0.5;

        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${mixR}, ${mixG}, ${mixB}, ${alpha.toFixed(3)})`;
        ctx.fill();
      }

      rafId = requestAnimationFrame(step);
    };

    const handleMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      pointer = { x: event.clientX, y: event.clientY, active: true };
    };

    const handleDown = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      ripples.push({ x: event.clientX, y: event.clientY, r: 8, alpha: 0.45 });
      if (ripples.length > 5) ripples.shift();
    };

    const handleLeave = () => {
      pointer.active = false;
    };

    const themeObserver = new MutationObserver(() => {
      isDark = document.documentElement.classList.contains('dark');
      if (reducedMotion) drawStatic();
    });

    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    resize();
    window.addEventListener('resize', resize);

    if (!reducedMotion) {
      window.addEventListener('pointermove', handleMove, { passive: true });
      window.addEventListener('pointerdown', handleDown, { passive: true });
      document.addEventListener('pointerleave', handleLeave);
      rafId = requestAnimationFrame(step);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      themeObserver.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerdown', handleDown);
      document.removeEventListener('pointerleave', handleLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 opacity-95"
    />
  );
}
