import { useState, type ReactNode } from 'react';

interface SquashToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel: string;
  uncheckedIcon?: ReactNode;
  checkedIcon?: ReactNode;
  size?: 'sm' | 'md';
  title?: string;
}

export function SquashToggle({
  checked,
  onChange,
  ariaLabel,
  uncheckedIcon,
  checkedIcon,
  size = 'md',
  title,
}: SquashToggleProps) {
  const [pulseCount, setPulseCount] = useState(0);

  const handleClick = () => {
    setPulseCount((c) => c + 1);
    onChange(!checked);
  };

  const trackSize = size === 'sm' ? 'h-6 w-11' : 'h-7 w-13';
  const thumbSize = size === 'sm' ? 'h-4.5 w-4.5' : 'h-5.5 w-5.5';
  const translateX = size === 'sm' ? (checked ? 20 : 2) : checked ? 26 : 2;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      title={title ?? ariaLabel}
      onClick={handleClick}
      className={[
        'relative inline-flex shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-250 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d6e58] dark:focus-visible:outline-[#34d399]',
        trackSize,
        checked
          ? 'border-[#0d6e58] bg-[#0d6e58] dark:border-[#34d399] dark:bg-[#34d399]'
          : 'border-[#c5d4cd] bg-[#e3ebe7] dark:border-[#2a3b34] dark:bg-[#1a2621]',
      ].join(' ')}
    >
      {uncheckedIcon && (
        <span
          aria-hidden="true"
          className={[
            'pointer-events-none absolute left-1.5 flex items-center justify-center transition-opacity',
            checked ? 'text-white/75 opacity-80 dark:text-[#071510]/65' : 'opacity-0',
          ].join(' ')}
        >
          {uncheckedIcon}
        </span>
      )}
      {checkedIcon && (
        <span
          aria-hidden="true"
          className={[
            'pointer-events-none absolute right-1.5 flex items-center justify-center transition-opacity',
            checked ? 'opacity-0' : 'text-[#566660] opacity-80 dark:text-[#a6b8b0]',
          ].join(' ')}
        >
          {checkedIcon}
        </span>
      )}

      <span
        className="pointer-events-none absolute left-0 flex items-center justify-center"
        style={{
          transform: `translate3d(${translateX}px, 0, 0)`,
          transition: 'transform 320ms cubic-bezier(0.34, 1.35, 0.64, 1)',
        }}
      >
        <span
          key={pulseCount}
          className={[
            'flex items-center justify-center rounded-full bg-white shadow-sm dark:bg-[#071510]',
            thumbSize,
            pulseCount > 0 ? 'animate-toggle-squash' : '',
          ].join(' ')}
        >
          {checked ? (
            checkedIcon ? (
              <span className="text-[#0d6e58] dark:text-[#34d399]">{checkedIcon}</span>
            ) : null
          ) : uncheckedIcon ? (
            <span className="text-[#42524c] dark:text-[#a6b8b0]">{uncheckedIcon}</span>
          ) : null}
        </span>
      </span>
    </button>
  );
}
