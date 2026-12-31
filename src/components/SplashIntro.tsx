import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, HelpCircle, ShieldCheck } from 'lucide-react';

interface SplashIntroProps {
  onComplete: () => void;
}

export function SplashIntro({ onComplete }: SplashIntroProps) {
  const [exiting, setExiting] = useState(false);
  const doneRef = useRef(onComplete);
  doneRef.current = onComplete;

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      doneRef.current();
      return;
    }

    const exitTimer = window.setTimeout(() => setExiting(true), 2850);
    const doneTimer = window.setTimeout(() => doneRef.current(), 3390);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  const handleSkip = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(() => doneRef.current(), 320);
  };

  return (
    <div
      role="presentation"
      onClick={handleSkip}
      className={[
        'fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#e6efe9] px-6 select-none dark:bg-[#0a0f0d]',
        exiting ? 'animate-splash-exit pointer-events-none' : '',
      ].join(' ')}
    >
      {/* Horizontal laser scanline */}
      <div
        aria-hidden="true"
        className="animate-scanline pointer-events-none absolute right-0 left-0 h-[2px] bg-gradient-to-r from-transparent via-[#10b981] to-transparent shadow-[0_0_24px_4px_rgba(16,185,129,0.55)]"
      />

      {/* Techfest HUD corner brackets */}
      <span aria-hidden="true" className="pointer-events-none absolute top-6 left-6 h-7 w-7 border-t-2 border-l-2 border-[#0d6e58]/50 dark:border-[#34d399]/55" />
      <span aria-hidden="true" className="pointer-events-none absolute top-6 right-6 h-7 w-7 border-t-2 border-r-2 border-[#0d6e58]/50 dark:border-[#34d399]/55" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-6 left-6 h-7 w-7 border-b-2 border-l-2 border-[#0d6e58]/50 dark:border-[#34d399]/55" />
      <span aria-hidden="true" className="pointer-events-none absolute right-6 bottom-6 h-7 w-7 border-r-2 border-b-2 border-[#0d6e58]/50 dark:border-[#34d399]/55" />

      {/* Large emerald ambient aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[520px] w-[520px] rounded-full bg-[#10b981]/16 blur-[130px] dark:bg-[#34d399]/16"
      />

      <div className="relative flex flex-col items-center text-center">
        {/* Big shield emblem with rotating orbital HUD rings + shockwave */}
        <div className="relative flex items-center justify-center">
          <span
            aria-hidden="true"
            className="animate-orbit-cw pointer-events-none absolute h-34 w-34 rounded-full border border-dashed border-[#0d6e58]/40 dark:border-[#34d399]/45"
          />
          <span
            aria-hidden="true"
            className="animate-orbit-ccw pointer-events-none absolute h-42 w-42 rounded-full border border-dotted border-[#0d6e58]/25 dark:border-[#34d399]/30"
          />
          <span
            aria-hidden="true"
            className="animate-splash-ring pointer-events-none absolute h-24 w-24 rounded-3xl border-2 border-[#0d6e58]/55 dark:border-[#34d399]/60"
          />
          <span
            aria-hidden="true"
            className="animate-splash-ring-2 pointer-events-none absolute h-24 w-24 rounded-3xl border border-[#10b981]/40 dark:border-[#34d399]/40"
          />
          <span className="animate-splash-badge relative flex h-22 w-22 items-center justify-center rounded-3xl bg-gradient-to-br from-[#0d6e58] to-[#10b981] text-white shadow-[0_24px_54px_-14px_rgba(13,110,88,0.55)] sm:h-24 sm:w-24 dark:from-[#34d399] dark:to-[#10b981] dark:text-[#071510] dark:shadow-[0_24px_56px_-14px_rgba(52,211,153,0.4)]">
            <ShieldCheck className="h-12 w-12 sm:h-13 sm:w-13" aria-hidden="true" />
          </span>
        </div>

        {/* Giant Editorial VagueCheck Wordmark — character-by-character reveal */}
        <div className="mt-7 flex flex-col items-center">
          <h1
            aria-label="VagueCheck"
            className="font-editorial relative inline-flex items-baseline text-7xl leading-none tracking-[-0.02em] text-[#111916] sm:text-8xl md:text-[128px] dark:text-[#eaf2ee]"
          >
            {'Vague'.split('').map((ch, idx) => (
              <span
                key={`v-${idx}`}
                aria-hidden="true"
                className="animate-splash-char"
                style={{ animationDelay: `${260 + idx * 95}ms` }}
              >
                {ch}
              </span>
            ))}
            <span className="inline-flex italic text-[#0d6e58] dark:text-[#34d399]">
              {'Check'.split('').map((ch, idx) => (
                <span
                  key={`c-${idx}`}
                  aria-hidden="true"
                  className="animate-splash-char"
                  style={{ animationDelay: `${260 + (idx + 5) * 95}ms` }}
                >
                  {ch}
                </span>
              ))}
            </span>
            <svg
              aria-hidden="true"
              viewBox="0 0 280 14"
              fill="none"
              className="pointer-events-none absolute -bottom-2 left-0 w-full"
            >
              <path
                d="M4 10C76 3 204 2.5 276 9"
                pathLength={160}
                stroke="#10b981"
                strokeWidth="3"
                strokeLinecap="round"
                className="animate-draw-underline"
                style={{ animationDelay: '1320ms' }}
              />
            </svg>
          </h1>

          <span
            className="font-mono-num animate-splash-pill mt-6 text-[11px] font-semibold tracking-[0.26em] text-[#566660] uppercase sm:text-xs dark:text-[#7f948b]"
            style={{ animationDelay: '1360ms' }}
          >
            Exact-Quote Checked · Zero Guesswork
          </span>
        </div>

        {/* Sequential honesty status pills */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
          <span
            className="animate-splash-pill inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300"
            style={{ animationDelay: '1560ms' }}
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Confirmed
          </span>
          <span
            className="animate-splash-pill inline-flex items-center gap-1.5 rounded-full border border-[#e5c968] bg-[#fdf8e1] px-3.5 py-1.5 text-xs font-semibold text-[#715000] dark:border-[#635015] dark:bg-[#2c240b] dark:text-[#f6dc6e]"
            style={{ animationDelay: '1740ms' }}
          >
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            Unclear
          </span>
          <span
            className="animate-splash-pill inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-800 dark:border-[#6e242b] dark:bg-[#301316] dark:text-red-300"
            style={{ animationDelay: '1920ms' }}
          >
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Missing
          </span>
        </div>

        {/* Wide emerald sweep bar */}
        <div className="mt-8 h-[3px] w-64 overflow-hidden rounded-full bg-[#d4e0da] sm:w-80 dark:bg-[#23302b]">
          <div className="animate-splash-bar h-full w-full rounded-full bg-gradient-to-r from-[#0d6e58] to-[#10b981] dark:from-[#10b981] dark:to-[#34d399]" />
        </div>
      </div>

      <span className="font-mono-num absolute bottom-6 text-[10px] tracking-widest text-[#566660]/70 uppercase dark:text-[#7f948b]/70">
        Click anywhere to skip
      </span>
    </div>
  );
}
