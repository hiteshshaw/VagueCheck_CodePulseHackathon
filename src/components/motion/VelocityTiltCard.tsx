import { useEffect, useRef, useState, type ReactNode } from 'react';

interface VelocityTiltCardProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  glareOpacity?: number;
}

export function VelocityTiltCard({
  children,
  className = '',
  maxTilt = 6,
  glareOpacity = 0.22,
}: VelocityTiltCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const lastRef = useRef<{ x: number; y: number; t: number } | null>(null);
  const [canTilt, setCanTilt] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const fine = window.matchMedia('(pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setCanTilt(fine && !reduced);
  }, []);

  const handleMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!canTilt || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;

    const now = performance.now();
    let boost = 1;
    if (lastRef.current) {
      const dx = event.clientX - lastRef.current.x;
      const dy = event.clientY - lastRef.current.y;
      const dt = Math.max(8, now - lastRef.current.t);
      const speed = Math.hypot(dx, dy) / dt; // px/ms
      boost = Math.min(1.65, 1 + speed * 0.28);
    }
    lastRef.current = { x: event.clientX, y: event.clientY, t: now };

    const ry = (px - 0.5) * 2 * maxTilt * boost;
    const rx = (0.5 - py) * 2 * maxTilt * boost;
    const limit = maxTilt * 1.65;

    setTilt({
      rx: Math.max(-limit, Math.min(limit, rx)),
      ry: Math.max(-limit, Math.min(limit, ry)),
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const handleLeave = () => {
    lastRef.current = null;
    setTilt((prev) => ({ ...prev, rx: 0, ry: 0, active: false }));
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={['relative will-change-transform', className].filter(Boolean).join(' ')}
      style={
        canTilt
          ? {
              transform: tilt.active
                ? `perspective(950px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateZ(6px)`
                : 'perspective(950px) rotateX(0deg) rotateY(0deg) translateZ(0px)',
              transition: tilt.active
                ? 'transform 110ms ease-out'
                : 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
            }
          : undefined
      }
    >
      {children}
      {canTilt && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] transition-opacity duration-300"
          style={{
            opacity: tilt.active ? 1 : 0,
            background: `radial-gradient(360px circle at ${tilt.gx}% ${tilt.gy}%, rgba(52, 211, 153, ${glareOpacity}), rgba(16, 185, 129, 0.04) 42%, transparent 72%)`,
          }}
        />
      )}
    </div>
  );
}
