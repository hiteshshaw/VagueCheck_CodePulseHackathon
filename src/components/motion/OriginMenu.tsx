import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

export interface OriginMenuItem {
  id: string;
  label: string;
  description?: string;
  dotClass?: string;
  active?: boolean;
  onSelect: () => void;
}

interface OriginMenuProps {
  trigger: (props: {
    open: boolean;
    onClick: () => void;
    'aria-expanded': boolean;
    'aria-haspopup': 'menu';
    'aria-controls': string;
  }) => ReactNode;
  items: OriginMenuItem[];
  align?: 'left' | 'right';
  menuWidthClass?: string;
  ariaLabel?: string;
}

export function OriginMenu({
  trigger,
  items,
  align = 'right',
  menuWidthClass = 'w-56',
  ariaLabel = 'Options menu',
}: OriginMenuProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{
    top: number;
    left?: number;
    right?: number;
    openUp: boolean;
  } | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const menuId = useId();

  const updatePosition = useCallback(() => {
    const triggerEl = rootRef.current;
    if (!triggerEl) return;
    const rect = triggerEl.getBoundingClientRect();
    const estimatedHeight = items.length * 52 + 16;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < estimatedHeight && rect.top > spaceBelow;

    if (align === 'right') {
      setCoords({
        top: openUp ? rect.top - 8 : rect.bottom + 8,
        right: Math.max(12, window.innerWidth - rect.right),
        openUp,
      });
    } else {
      setCoords({
        top: openUp ? rect.top - 8 : rect.bottom + 8,
        left: Math.max(12, rect.left),
        openUp,
      });
    }
  }, [align, items.length]);

  useLayoutEffect(() => {
    if (!open) {
      setCoords(null);
      return;
    }
    updatePosition();
    const onScrollOrResize = () => updatePosition();
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!rootRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
        requestAnimationFrame(() => lastTriggerRef.current?.focus());
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open || !coords) return;
    const activeIdx = Math.max(
      0,
      items.findIndex((i) => i.active)
    );
    const frame = requestAnimationFrame(() => {
      itemRefs.current[activeIdx]?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [open, coords, items]);

  const handleMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const count = items.length;
    if (count === 0) return;
    const current = itemRefs.current.findIndex((el) => el === document.activeElement);

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const next = (current + 1 + count) % count;
      itemRefs.current[next]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prev = (current - 1 + count) % count;
      itemRefs.current[prev]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      itemRefs.current[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      itemRefs.current[count - 1]?.focus();
    }
  };

  const originClass = coords?.openUp
    ? align === 'right'
      ? 'origin-bottom-right'
      : 'origin-bottom-left'
    : align === 'right'
      ? 'origin-top-right'
      : 'origin-top-left';

  const menuNode =
    open && coords ? (
      <div
        ref={menuRef}
        id={menuId}
        role="menu"
        aria-label={ariaLabel}
        onKeyDown={handleMenuKeyDown}
        style={{
          position: 'fixed',
          top: `${coords.top}px`,
          left: coords.left !== undefined ? `${coords.left}px` : undefined,
          right: coords.right !== undefined ? `${coords.right}px` : undefined,
          transform: coords.openUp ? 'translateY(-100%)' : undefined,
        }}
        className={[
          'paper-popover animate-origin-in z-[9999] max-w-[calc(100vw-2rem)] rounded-2xl p-1.5',
          originClass,
          menuWidthClass,
        ].join(' ')}
      >
        {items.map((item, idx) => (
          <button
            key={item.id}
            ref={(el) => {
              itemRefs.current[idx] = el;
            }}
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              item.onSelect();
            }}
            className={[
              'flex w-full cursor-pointer items-start gap-2.5 rounded-xl px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0d6e58] dark:focus-visible:outline-[#34d399]',
              item.active
                ? 'bg-[#0d6e58]/10 text-[#08392f] dark:bg-[#34d399]/15 dark:text-[#eaf2ee]'
                : 'text-[#111916] hover:bg-[#ebf1ee] dark:text-[#eaf2ee] dark:hover:bg-[#1e2c26]',
            ].join(' ')}
          >
            {item.dotClass && (
              <span
                aria-hidden="true"
                className={['mt-1.5 h-2 w-2 shrink-0 rounded-full', item.dotClass].join(' ')}
              />
            )}
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-2 text-xs font-semibold">
                <span className="truncate">{item.label}</span>
                {item.active && (
                  <span className="font-mono-num text-[10px] font-semibold text-[#0d6e58] dark:text-[#34d399]">
                    Active
                  </span>
                )}
              </span>
              {item.description && (
                <span className="mt-0.5 block text-[11px] leading-snug text-[#566660] dark:text-[#7f948b]">
                  {item.description}
                </span>
              )}
            </span>
          </button>
        ))}
      </div>
    ) : null;

  return (
    <div ref={rootRef} className="relative inline-block">
      {trigger({
        open,
        onClick: () => {
          if (!open && document.activeElement instanceof HTMLElement) {
            lastTriggerRef.current = document.activeElement;
          }
          setOpen((prev) => !prev);
        },
        'aria-expanded': open,
        'aria-haspopup': 'menu',
        'aria-controls': menuId,
      })}

      {menuNode && typeof document !== 'undefined' ? createPortal(menuNode, document.body) : null}
    </div>
  );
}
