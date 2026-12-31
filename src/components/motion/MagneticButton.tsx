import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

interface MagneticButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  loading?: boolean;
  loadingStages?: string[];
  variant?: 'primary' | 'secondary';
  size?: 'sm' | 'md' | 'lg';
  maxOffset?: number;
}

export function MagneticButton({
  children,
  loading = false,
  loadingStages = ['Working…'],
  variant = 'primary',
  size = 'md',
  maxOffset = 9,
  disabled = false,
  className = '',
  onPointerMove,
  onPointerLeave,
  ...rest
}: MagneticButtonProps) {
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [stageIndex, setStageIndex] = useState(0);
  const [canMagnet, setCanMagnet] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setCanMagnet(finePointer && !reduced);
  }, []);

  useEffect(() => {
    if (!loading) {
      setStageIndex(0);
      return;
    }
    setOffset({ x: 0, y: 0 });
    if (loadingStages.length <= 1) return;
    const timer = window.setInterval(() => {
      setStageIndex((prev) => (prev + 1) % loadingStages.length);
    }, 1800);
    return () => window.clearInterval(timer);
  }, [loading, loadingStages.length]);

  const handleMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    onPointerMove?.(event);
    if (!canMagnet || disabled || loading || !btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const relX = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const relY = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    const clampedX = Math.max(-1, Math.min(1, relX));
    const clampedY = Math.max(-1, Math.min(1, relY));
    setOffset({
      x: Number((clampedX * maxOffset).toFixed(2)),
      y: Number((clampedY * (maxOffset * 0.72)).toFixed(2)),
    });
  };

  const handleLeave = (event: React.PointerEvent<HTMLButtonElement>) => {
    onPointerLeave?.(event);
    setOffset({ x: 0, y: 0 });
  };

  const baseVariant =
    variant === 'primary'
      ? 'bg-[#0d6e58] text-white shadow-[0_12px_28px_-12px_rgba(13,110,88,0.65)] hover:bg-[#0b5847] dark:bg-[#34d399] dark:text-[#071510] dark:shadow-[0_12px_30px_-12px_rgba(52,211,153,0.45)] dark:hover:bg-[#10b981]'
      : 'border border-[#d4e0da] bg-white/85 text-[#111916] hover:bg-white dark:border-[#23302b] dark:bg-[#18221e]/90 dark:text-[#eaf2ee] dark:hover:bg-[#1e2c26]';

  const sizeClass =
    size === 'lg'
      ? 'px-6 py-3 text-sm font-semibold'
      : size === 'sm'
        ? 'px-3.5 py-1.5 text-xs font-semibold'
        : 'px-4.5 py-2.5 text-sm font-semibold';

  const currentStage = loadingStages[stageIndex] ?? loadingStages[0] ?? 'Working…';

  return (
    <button
      ref={btnRef}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        transition:
          offset.x === 0 && offset.y === 0
            ? 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1), min-width 300ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 280ms ease, background-color 180ms ease, opacity 180ms ease'
            : 'transform 120ms ease-out, min-width 300ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 280ms ease, background-color 180ms ease, opacity 180ms ease',
      }}
      className={[
        'relative inline-flex items-center justify-center gap-2 overflow-hidden select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d6e58] dark:focus-visible:outline-[#34d399]',
        loading ? 'min-w-[176px] cursor-wait rounded-full' : 'cursor-pointer rounded-xl',
        disabled && !loading ? 'cursor-not-allowed opacity-50' : '',
        baseVariant,
        sizeClass,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {loading && (
        <>
          <span
            aria-hidden="true"
            className="animate-progress-sweep pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent dark:via-[#071510]/18"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] bg-white/20 dark:bg-[#071510]/15"
          >
            <span className="animate-progress-sweep block h-full w-1/2 rounded-full bg-white/80 dark:bg-[#071510]/60" />
          </span>
        </>
      )}
      <span className="relative z-10 inline-flex items-center gap-2 whitespace-nowrap">
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>{currentStage}</span>
          </>
        ) : (
          children
        )}
      </span>
    </button>
  );
}
