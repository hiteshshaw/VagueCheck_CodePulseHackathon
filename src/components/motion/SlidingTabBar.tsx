import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

export interface TabOption<T extends string> {
  id: T;
  label: string;
  count?: number;
  icon?: ReactNode;
  tabId: string;
  panelId: string;
}

interface SlidingTabBarProps<T extends string> {
  options: TabOption<T>[];
  activeId: T;
  onChange: (id: T) => void;
  ariaLabel: string;
  className?: string;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  scrollable?: boolean;
}

export function SlidingTabBar<T extends string>({
  options,
  activeId,
  onChange,
  ariaLabel,
  className = '',
  size = 'sm',
  fullWidth = false,
  scrollable = false,
}: SlidingTabBarProps<T>) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pill, setPill] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const measure = useCallback(() => {
    const el = tabRefs.current[activeId];
    if (!el) return;
    setPill({
      left: el.offsetLeft,
      width: el.offsetWidth,
      ready: true,
    });
  }, [activeId]);

  useLayoutEffect(() => {
    measure();
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => measure());
    observer.observe(container);
    Object.values(tabRefs.current).forEach((node) => {
      if (node) observer.observe(node);
    });
    return () => observer.disconnect();
  }, [measure, options.length]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = options.findIndex((o) => o.id === activeId);
    if (currentIndex === -1) return;

    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % options.length;
    else if (event.key === 'ArrowLeft')
      nextIndex = (currentIndex - 1 + options.length) % options.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = options.length - 1;

    if (nextIndex !== null) {
      event.preventDefault();
      const target = options[nextIndex];
      onChange(target.id);
      tabRefs.current[target.id]?.focus();
    }
  };

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={[
        'relative inline-flex items-center gap-0.5 rounded-xl border border-[#d4e0da] bg-[#ebf1ee]/80 p-1 backdrop-blur-md dark:border-[#23302b] dark:bg-[#111815]/85',
        fullWidth ? 'flex w-full' : '',
        scrollable ? 'max-w-full overflow-x-auto vc-scroll' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1 bottom-1 left-0 rounded-lg bg-[#0d6e58] shadow-[0_6px_16px_-6px_rgba(13,110,88,0.55)] dark:bg-[#34d399] dark:shadow-[0_6px_18px_-6px_rgba(52,211,153,0.45)]"
        style={{
          width: `${pill.width}px`,
          transform: `translate3d(${pill.left}px, 0, 0)`,
          opacity: pill.ready ? 1 : 0,
          transition: pill.ready
            ? 'transform 340ms cubic-bezier(0.34, 1.35, 0.64, 1), width 300ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease'
            : 'opacity 180ms ease',
        }}
      />

      {options.map((opt) => {
        const isActive = opt.id === activeId;
        return (
          <button
            key={opt.id}
            ref={(node) => {
              tabRefs.current[opt.id] = node;
            }}
            id={opt.tabId}
            role="tab"
            type="button"
            aria-selected={isActive}
            aria-controls={opt.panelId}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(opt.id)}
            className={[
              'relative z-10 inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg font-medium whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d6e58] dark:focus-visible:outline-[#34d399]',
              fullWidth ? 'flex-1' : '',
              size === 'md' ? 'px-3.5 py-2 text-sm' : 'px-2.5 py-1.5 text-xs',
              isActive
                ? 'text-white dark:text-[#071510]'
                : 'text-[#42524c] hover:text-[#111916] dark:text-[#a6b8b0] dark:hover:text-[#eaf2ee]',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {opt.icon && <span className="shrink-0">{opt.icon}</span>}
            <span>{opt.label}</span>
            {typeof opt.count === 'number' && (
              <span
                className={[
                  'font-mono-num rounded-md px-1.5 py-0.5 text-[10px] leading-none font-semibold transition-colors',
                  isActive
                    ? 'bg-white/20 text-white dark:bg-[#071510]/15 dark:text-[#071510]'
                    : 'bg-white/80 text-[#566660] dark:bg-[#1e2b25] dark:text-[#a6b8b0]',
                ].join(' ')}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
