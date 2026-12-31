import { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';

interface SearchExpandProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
}

export function SearchExpand({
  value,
  onChange,
  placeholder = 'Filter points…',
  ariaLabel = 'Filter extracted points',
}: SearchExpandProps) {
  const [expanded, setExpanded] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const isOpen = expanded || value.length > 0;

  useEffect(() => {
    if (expanded) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 60);
      return () => window.clearTimeout(id);
    }
  }, [expanded]);

  const handleClearAndCollapse = () => {
    onChange('');
    setExpanded(false);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      handleClearAndCollapse();
    }
  };

  return (
    <div
      className={[
        'relative flex h-9 items-center overflow-hidden rounded-lg border border-[#d4e0da] bg-white/80 backdrop-blur-md transition-[width,background-color,border-color] duration-300 dark:border-[#23302b] dark:bg-[#111815]/85',
        isOpen ? 'w-full sm:w-48 border-[#0d6e58]/45 dark:border-[#34d399]/40' : 'w-9',
      ].join(' ')}
      style={{
        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <button
        type="button"
        aria-label={isOpen ? 'Focus search input' : 'Search points'}
        aria-expanded={isOpen}
        onClick={() => {
          setExpanded(true);
          window.setTimeout(() => inputRef.current?.focus(), 40);
        }}
        className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center text-[#42524c] transition-colors hover:text-[#0d6e58] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0d6e58] dark:text-[#a6b8b0] dark:hover:text-[#34d399] dark:focus-visible:outline-[#34d399]"
      >
        <Search className="h-4 w-4" aria-hidden="true" />
      </button>

      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => {
          if (!value) setExpanded(false);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        aria-label={ariaLabel}
        tabIndex={isOpen ? 0 : -1}
        className={[
          'h-full min-w-0 flex-1 bg-transparent pr-1 text-xs text-[#111916] placeholder-[#566660] outline-none transition-opacity duration-200 dark:text-[#eaf2ee] dark:placeholder-[#7f948b]',
          isOpen ? 'opacity-100' : 'pointer-events-none opacity-0',
        ].join(' ')}
      />

      {isOpen && (
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={handleClearAndCollapse}
          aria-label="Clear search"
          className="mr-1 flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-[#566660] transition-colors hover:bg-[#ebf1ee] hover:text-[#111916] dark:text-[#7f948b] dark:hover:bg-[#1e2c26] dark:hover:text-[#eaf2ee]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
