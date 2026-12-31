import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  FileSearch,
  Lock,
  MessageSquareQuote,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Undo2,
} from 'lucide-react';
import { MAX_REQUEST_LENGTH } from '../lib/constants.js';
import { SAMPLE_REQUESTS } from '../data/samples.js';
import { MagneticButton } from './motion/MagneticButton.js';
import { OriginMenu } from './motion/OriginMenu.js';
import { ScrollReveal } from './motion/ScrollReveal.js';
import { VelocityTiltCard } from './motion/VelocityTiltCard.js';
import { StatusBadge } from './StatusBadge.js';

interface RequestInputProps {
  text: string;
  onTextChange: (next: string) => void;
  onSubmit: () => void;
  onSelectSample: (sampleId: string) => void;
  onPreviewMatchingSample?: () => void;
  onResumeWorkspace?: () => void;
  hasWorkspace?: boolean;
  loading: boolean;
  error: { message: string; status?: number } | null;
  canPreviewSample: boolean;
}

const SAMPLE_DOTS: Record<string, string> = {
  'vague-bakery': 'bg-[#d9a422]',
  'detailed-saas': 'bg-emerald-500',
  'contradictory-clinic': 'bg-red-500',
};

const PLACEHOLDER_EXAMPLES = [
  '“Hey! We need a modern, simple site ASAP, maybe with a booking page and Stripe.”',
  '“Need a 3-page SaaS site on Vercel by March 28 — Maya will send copy by March 10.”',
  '“Strictly static with no backend… also please add Stripe deposits and Google Calendar sync.”',
];

export function RequestInput({
  text,
  onTextChange,
  onSubmit,
  onSelectSample,
  onPreviewMatchingSample,
  onResumeWorkspace,
  hasWorkspace = false,
  loading,
  error,
  canPreviewSample,
}: RequestInputProps) {
  const [validationError, setValidationError] = useState<string | null>(null);
  const [typedPlaceholder, setTypedPlaceholder] = useState('');
  const charCount = text.length;
  const charPct = Math.min(100, Math.round((charCount / MAX_REQUEST_LENGTH) * 100));
  const overLimit = charCount > MAX_REQUEST_LENGTH;
  const isBusy503 = error?.status === 503;

  useEffect(() => {
    if (text.length > 0) return;

    const reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      setTypedPlaceholder(PLACEHOLDER_EXAMPLES[0]);
      return;
    }

    let phraseIdx = 0;
    let charIdx = 0;
    let deleting = false;
    let timerId = 0;

    const tick = () => {
      const phrase = PLACEHOLDER_EXAMPLES[phraseIdx];
      if (!deleting) {
        charIdx += 1;
        setTypedPlaceholder(phrase.slice(0, charIdx));
        if (charIdx >= phrase.length) {
          deleting = true;
          timerId = window.setTimeout(tick, 1800);
          return;
        }
        timerId = window.setTimeout(tick, 34);
      } else {
        charIdx -= 1;
        setTypedPlaceholder(phrase.slice(0, charIdx));
        if (charIdx <= 0) {
          deleting = false;
          phraseIdx = (phraseIdx + 1) % PLACEHOLDER_EXAMPLES.length;
          timerId = window.setTimeout(tick, 320);
          return;
        }
        timerId = window.setTimeout(tick, 16);
      }
    };

    timerId = window.setTimeout(tick, 450);
    return () => window.clearTimeout(timerId);
  }, [text.length]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!text.trim()) {
      setValidationError('Paste a client message or pick an example below first.');
      return;
    }
    if (text.length > MAX_REQUEST_LENGTH) {
      setValidationError(
        `Please shorten the request to ${MAX_REQUEST_LENGTH.toLocaleString()} characters or fewer.`
      );
      return;
    }
    setValidationError(null);
    onSubmit();
  };

  return (
    <main className="relative z-10 mx-auto w-full px-5 pb-16 sm:px-8 lg:px-12">
      {/* Above-the-fold Centered Wide Hero + Composer */}
      <div className="flex min-h-[calc(100vh-3.75rem)] flex-col items-center justify-center py-6 sm:py-8">
        {/* Centered Editorial Hero */}
        <div className="mx-auto max-w-5xl text-center">
          <h1
            aria-label="Turn vague requests into honest briefs."
            className="font-editorial text-4xl leading-[1.04] font-normal tracking-[-0.02em] text-[#111916] sm:text-6xl xl:text-[72px] dark:text-[#eaf2ee]"
          >
            {'Turn vague requests into '.split('').map((ch, idx) => (
              <span
                key={`h1-${idx}`}
                aria-hidden="true"
                className="animate-headline-char"
                style={
                  {
                    '--char-enter-delay': `${100 + idx * 34}ms`,
                    '--char-wave-delay': `${2100 + idx * 55}ms`,
                  } as React.CSSProperties
                }
              >
                {ch === ' ' ? '\u00A0' : ch}
              </span>
            ))}
            <span className="relative inline-block italic text-[#0d6e58] dark:text-[#34d399]">
              {'honest'.split('').map((ch, idx) => (
                <span
                  key={`h2-${idx}`}
                  aria-hidden="true"
                  className="animate-headline-char"
                  style={
                    {
                      '--char-enter-delay': `${100 + (25 + idx) * 34}ms`,
                      '--char-wave-delay': `${2100 + (25 + idx) * 55}ms`,
                    } as React.CSSProperties
                  }
                >
                  {ch}
                </span>
              ))}
              <svg
                aria-hidden="true"
                viewBox="0 0 140 12"
                fill="none"
                className="pointer-events-none absolute -bottom-1 left-0 w-full"
              >
                <path
                  d="M2 8.5C36 2.5 98 2.2 138 7.5"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  className="animate-draw-underline"
                  style={{ animationDelay: '1150ms' }}
                />
              </svg>
            </span>
            {' briefs.'.split('').map((ch, idx) => (
              <span
                key={`h3-${idx}`}
                aria-hidden="true"
                className="animate-headline-char"
                style={
                  {
                    '--char-enter-delay': `${100 + (31 + idx) * 34}ms`,
                    '--char-wave-delay': `${2100 + (31 + idx) * 55}ms`,
                  } as React.CSSProperties
                }
              >
                {ch === ' ' ? '\u00A0' : ch}
              </span>
            ))}
          </h1>
        </div>

        {/* Seamless Bespoke Editorial Workbench Composer (no nested double-box) */}
        <div
          className="animate-hero-in relative z-30 mx-auto mt-6 w-full max-w-5xl"
          style={{ animationDelay: '210ms' }}
        >
          <form onSubmit={handleSubmit} className="composer-frame">
            {/* Periodic subtle glass specular sheen across the surface */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
            >
              <div className="animate-composer-sheen absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-emerald-400/10 to-transparent dark:via-[#34d399]/10" />
            </div>

            {/* Minimal inline header row */}
            <div className="relative flex flex-wrap items-center justify-between gap-2 px-5 pt-4 pb-2 sm:px-6">
              <div className="flex items-center gap-2.5">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:hidden" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#0d6e58] dark:bg-[#34d399]" />
                </span>
                <label
                  htmlFor="client-request-input"
                  className="font-mono-num text-[11px] font-semibold tracking-wider text-[#111916] uppercase dark:text-[#eaf2ee]"
                >
                  Client request
                </label>
                <span className="hidden text-[11px] text-[#566660] sm:inline dark:text-[#7f948b]">
                  · Email · Slack · WhatsApp
                </span>
              </div>

              <div className="flex items-center gap-3">
                {text.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onTextChange('');
                      setValidationError(null);
                    }}
                    className="cursor-pointer text-[11px] font-semibold text-[#566660] underline-offset-2 transition-colors hover:text-[#111916] hover:underline dark:text-[#7f948b] dark:hover:text-[#eaf2ee]"
                  >
                    Clear
                  </button>
                )}
                <span
                  className={[
                    'font-mono-num text-[11px] font-medium',
                    overLimit
                      ? 'text-[#a8242f] dark:text-[#fca5a5]'
                      : 'text-[#566660] dark:text-[#7f948b]',
                  ].join(' ')}
                >
                  {charCount.toLocaleString()} / {MAX_REQUEST_LENGTH.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Borderless unified writing surface with subtle animated editorial left margin accent */}
            <div className="px-5 pt-1 pb-3 sm:px-6">
              <div className="relative pl-4">
                <span
                  aria-hidden="true"
                  className="animate-rail-pulse pointer-events-none absolute top-1 bottom-1 left-0 w-[2px] rounded-full bg-gradient-to-b from-[#0d6e58] via-[#10b981] to-transparent dark:from-[#34d399] dark:via-[#10b981] dark:to-transparent"
                />
                {text.length === 0 && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-1 left-4 pr-2 text-[15px] leading-[1.7] text-[#566660]/75 dark:text-[#7f948b]/75"
                  >
                    <span>Paste the raw client project message here… </span>
                    <span className="text-[#0d6e58]/85 dark:text-[#34d399]/80">
                      {typedPlaceholder}
                    </span>
                    <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-[#0d6e58] align-baseline dark:bg-[#34d399]" />
                  </div>
                )}
                <textarea
                  id="client-request-input"
                  value={text}
                  onChange={(e) => {
                    onTextChange(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  onKeyDown={(e) => {
                    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !loading && !overLimit) {
                      e.preventDefault();
                      handleSubmit(e);
                    }
                  }}
                  rows={6}
                  aria-label="Paste the raw client project message here"
                  className="vc-scroll relative z-10 w-full resize-y bg-transparent py-1 text-[15px] leading-[1.7] text-[#111916] outline-none dark:text-[#eaf2ee]"
                />
              </div>

              {validationError && (
                <p
                  role="alert"
                  className="mt-3 flex items-center gap-2 rounded-xl border border-[#f0bfc3] bg-[#fdf0f1] px-3 py-2 text-xs font-medium text-[#a8242f] dark:border-[#63252c] dark:bg-[#2c1316] dark:text-[#fca5a5]"
                >
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{validationError}</span>
                </p>
              )}

              {error && (
                <div
                  role="alert"
                  className={[
                    'mt-3 rounded-xl border p-3.5 text-xs',
                    isBusy503
                      ? 'border-[#eed384] bg-[#fef7e0] text-[#8a5a00] dark:border-[#5c4716] dark:bg-[#29200c] dark:text-[#fcd34d]'
                      : 'border-[#f0bfc3] bg-[#fdf0f1] text-[#a8242f] dark:border-[#63252c] dark:bg-[#2c1316] dark:text-[#fca5a5]',
                  ].join(' ')}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="font-semibold">
                          {isBusy503 ? 'Model is busy.' : 'Review could not complete.'}
                        </p>
                        <p className="mt-0.5 leading-relaxed opacity-90">{error.message}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={onSubmit}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-current/25 bg-white/80 px-3 py-1.5 font-semibold transition-colors hover:bg-white dark:bg-black/25 dark:hover:bg-black/40"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        Retry
                      </button>
                      {!isBusy503 && canPreviewSample && onPreviewMatchingSample && (
                        <button
                          type="button"
                          onClick={onPreviewMatchingSample}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-current/25 px-3 py-1.5 font-semibold transition-colors hover:bg-white/60 dark:hover:bg-black/30"
                        >
                          Preview sample data
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Clean hairline bottom toolbar */}
            <div className="relative flex flex-wrap items-center justify-between gap-3 border-t border-[#d4e0da]/80 px-5 py-3 sm:px-6 dark:border-[#23302b]/90">
              {charCount > 0 && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 right-0 left-0 h-[1.5px] bg-transparent"
                >
                  <span
                    className={[
                      'block h-full transition-[width] duration-200',
                      overLimit ? 'bg-[#a8242f]' : 'bg-[#0d6e58] dark:bg-[#34d399]',
                    ].join(' ')}
                    style={{ width: `${charPct}%` }}
                  />
                </span>
              )}

              <div className="flex flex-wrap items-center gap-2.5">
                <OriginMenu
                  align="left"
                  ariaLabel="Try an example client request"
                  menuWidthClass="w-64"
                  items={SAMPLE_REQUESTS.map((sample) => ({
                    id: sample.id,
                    label: sample.label,
                    description: `${sample.shortDesc} · ${sample.channel}`,
                    dotClass: SAMPLE_DOTS[sample.id] ?? 'bg-emerald-500',
                    onSelect: () => onSelectSample(sample.id),
                  }))}
                  trigger={(props) => (
                    <button
                      type="button"
                      {...props}
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#c8d6cf] bg-[#f5f7f5]/80 px-3 text-xs font-semibold text-[#111916] transition-colors hover:bg-[#e8efec] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d6e58] dark:border-[#293832] dark:bg-[#18221e]/80 dark:text-[#eaf2ee] dark:hover:bg-[#1f2d27] dark:focus-visible:outline-[#34d399]"
                    >
                      <span>Try an example</span>
                      <ChevronDown
                        className={[
                          'h-3.5 w-3.5 text-[#566660] transition-transform duration-200 dark:text-[#7f948b]',
                          props.open ? 'rotate-180' : '',
                        ].join(' ')}
                        aria-hidden="true"
                      />
                    </button>
                  )}
                />
                {hasWorkspace && onResumeWorkspace && (
                  <button
                    type="button"
                    onClick={onResumeWorkspace}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#0d6e58]/30 bg-[#ecfdf5] px-3 text-xs font-semibold text-[#0d6e58] transition-colors hover:bg-[#d1fae5] dark:border-[#34d399]/35 dark:bg-[#0f241d] dark:text-[#34d399]"
                  >
                    Resume brief
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3">
                <span className="font-mono-num hidden text-[10px] text-[#566660] sm:inline dark:text-[#7f948b]">
                  Ctrl/⌘ + ↵
                </span>
                <MagneticButton
                  type="submit"
                  size="md"
                  loading={loading}
                  disabled={overLimit}
                  loadingStages={['Analyzing request…', 'Verifying quotes…']}
                >
                  <span>Review</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </MagneticButton>
              </div>
            </div>
          </form>

            {/* Centered Quick Demo pills */}
            <div
              className="animate-hero-in mt-4 flex flex-wrap items-center justify-center gap-2 text-xs"
              style={{ animationDelay: '280ms' }}
            >
              <span className="font-mono-num text-[10px] font-semibold tracking-wider text-[#566660] uppercase dark:text-[#7f948b]">
                Try live sample:
              </span>
              {SAMPLE_REQUESTS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => onSelectSample(sample.id)}
                  className="group inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#d4e0da] bg-white px-3 py-1 text-[11px] font-semibold text-[#111916] shadow-2xs transition-all hover:-translate-y-0.5 hover:border-[#0d6e58]/45 dark:border-[#23302b] dark:bg-[#111815] dark:text-[#eaf2ee] dark:hover:border-[#34d399]/45"
                >
                  <span
                    aria-hidden="true"
                    className={['h-1.5 w-1.5 rounded-full', SAMPLE_DOTS[sample.id] ?? 'bg-[#0d6e58]'].join(' ')}
                  />
                  <span>{sample.label}</span>
                  <span className="font-normal text-[#566660] dark:text-[#7f948b]">
                    · {sample.shortDesc}
                  </span>
                  <ArrowRight
                    className="h-3 w-3 text-[#566660] opacity-0 transition-all group-hover:translate-x-0.5 group-hover:text-[#0d6e58] group-hover:opacity-100 dark:group-hover:text-[#34d399]"
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>

            {/* Crisp centered trust & privacy bar */}
            <div
              className="animate-hero-in mt-3.5 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[11px] text-[#566660] dark:text-[#7f948b]"
              style={{ animationDelay: '330ms' }}
            >
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>
                  Text is sent to a model provider for analysis. No database, no login, nothing stored
                  or logged.
                </span>
              </span>
            </div>
          </div>
      </div>

      {/* Asymmetric Bento Showcase Grid */}
      <section
        aria-label="How VagueCheck works"
        className="mx-auto max-w-[1200px] border-t border-[#d4e0da] pt-12 dark:border-[#23302b]"
      >
        <div className="mb-7 flex flex-col items-center justify-between gap-2 text-center sm:flex-row sm:text-left">
          <div>
            <p className="font-mono-num text-[11px] font-semibold tracking-widest text-[#0d6e58] uppercase dark:text-[#34d399]">
              How it works
            </p>
            <h2 className="font-editorial mt-1 text-3xl text-[#111916] sm:text-4xl dark:text-[#eaf2ee]">
              Every claim earns an exact quote
            </h2>
          </div>
          <p className="max-w-xs text-xs leading-relaxed text-[#566660] dark:text-[#7f948b]">
            Built for independent freelancers and small studios who refuse to guess scope.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          {/* Bento Tile 1 (7 cols): Rich Before -> After visual showcase */}
          <ScrollReveal delayMs={0} className="md:col-span-7">
            <VelocityTiltCard className="h-full rounded-2xl">
              <div className="paper-card flex h-full flex-col justify-between rounded-2xl p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num text-[10px] font-semibold tracking-widest text-[#566660] uppercase dark:text-[#7f948b]">
                    Before → After
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#a7f3d0] bg-[#ecfdf5] px-2.5 py-0.5 text-[10px] font-semibold text-[#0d6e58] dark:border-[#1b4738] dark:bg-[#0d231c] dark:text-[#34d399]">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    Exact-quote checked
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex flex-col justify-between rounded-xl border border-[#d4e0da] bg-[#f5f7f5] p-3.5 dark:border-[#23302b] dark:bg-[#0d1411]">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono-num text-[10px] font-semibold text-[#566660] uppercase dark:text-[#7f948b]">
                          WhatsApp · Client
                        </span>
                        <span className="font-mono-num text-[9px] text-[#566660] dark:text-[#7f948b]">
                          10:42 AM
                        </span>
                      </div>
                      <p className="mt-2.5 text-xs leading-relaxed text-[#42524c] dark:text-[#a6b8b0]">
                        “Need a{' '}
                        <mark className="rounded bg-[#fef7e0] px-1 text-[#8a5a00] underline decoration-[#d9a422] decoration-2 underline-offset-2 dark:bg-[#29200c] dark:text-[#fcd34d]">
                          modern, simple
                        </mark>{' '}
                        site for Hearth &amp; Crumb,{' '}
                        <mark className="rounded bg-[#fef7e0] px-1 text-[#8a5a00] underline decoration-[#d9a422] decoration-2 underline-offset-2 dark:bg-[#29200c] dark:text-[#fcd34d]">
                          maybe
                        </mark>{' '}
                        a menu page. Launch{' '}
                        <mark className="rounded bg-[#fef7e0] px-1 text-[#8a5a00] underline decoration-[#d9a422] decoration-2 underline-offset-2 dark:bg-[#29200c] dark:text-[#fcd34d]">
                          ASAP
                        </mark>
                        !”
                      </p>
                    </div>
                    <div className="mt-3 flex items-center gap-1.5 border-t border-[#d4e0da] pt-2 text-[10px] text-[#8a5a00] dark:border-[#23302b] dark:text-[#fcd34d]">
                      <ShieldAlert className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span className="font-semibold">3 vague terms flagged</span>
                    </div>
                  </div>

                  <ul className="space-y-2 text-[11px]">
                    <li className="flex items-start justify-between gap-2 rounded-xl border border-[#d4e0da] border-l-[3px] border-l-[#0d6e58] bg-white p-2.5 dark:border-[#23302b] dark:border-l-[#34d399] dark:bg-[#111815]">
                      <span className="font-medium text-[#111916] dark:text-[#eaf2ee]">
                        Bakery website for Hearth &amp; Crumb
                      </span>
                      <StatusBadge status="Confirmed" size="xs" />
                    </li>
                    <li className="flex items-start justify-between gap-2 rounded-xl border border-[#d4e0da] border-l-[3px] border-l-[#d9a422] bg-white p-2.5 dark:border-[#23302b] dark:bg-[#111815]">
                      <span className="font-medium text-[#111916] dark:text-[#eaf2ee]">
                        “Launch ASAP” — no calendar date
                      </span>
                      <StatusBadge status="Unclear" size="xs" />
                    </li>
                    <li className="flex items-start justify-between gap-2 rounded-xl border border-[#d4e0da] border-l-[3px] border-l-[#a8242f] bg-white p-2.5 dark:border-[#23302b] dark:bg-[#111815]">
                      <span className="font-medium text-[#111916] dark:text-[#eaf2ee]">
                        QA &amp; definition of done
                      </span>
                      <StatusBadge status="Missing" size="xs" />
                    </li>
                  </ul>
                </div>
              </div>
            </VelocityTiltCard>
          </ScrollReveal>

          {/* Bento Tile 2 (5 cols): High-Contrast Honesty Contract */}
          <ScrollReveal delayMs={90} className="md:col-span-5">
            <VelocityTiltCard className="h-full rounded-2xl">
              <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-[#23302b] bg-[#111916] p-5 text-[#eaf2ee] shadow-md dark:border-[#293832] dark:bg-[#141f1b]">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-12 -right-12 h-36 w-36 rounded-full bg-[#34d399]/18 blur-2xl"
                />
                <div className="relative flex items-center justify-between">
                  <span className="font-mono-num text-[10px] font-semibold tracking-widest text-[#34d399] uppercase">
                    Honesty contract
                  </span>
                  <ShieldCheck className="h-4 w-4 text-[#34d399]" aria-hidden="true" />
                </div>

                <p className="font-editorial relative mt-3 text-[26px] leading-[1.15] text-[#eaf2ee]">
                  Never present an assumption as a confirmed fact.
                </p>

                <ul className="relative mt-4 space-y-2.5 text-xs text-[#b4c5bd]">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#34d399]" aria-hidden="true" />
                    <span>Briefs &amp; checklists include Confirmed facts only.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#fcd34d]" aria-hidden="true" />
                    <span>Open areas stay explicitly labeled “To be confirmed”.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#34d399]" aria-hidden="true" />
                    <span>Unquoted manual overrides carry a visible warning.</span>
                  </li>
                </ul>
              </div>
            </VelocityTiltCard>
          </ScrollReveal>

          {/* Bento Tile 3 (4 cols): 01 Verbatim Verification with mini visual */}
          <ScrollReveal delayMs={150} className="md:col-span-4">
            <VelocityTiltCard className="h-full rounded-2xl">
              <div className="paper-card flex h-full flex-col justify-between rounded-2xl p-5">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d4e0da] bg-[#f5f7f5] text-[#0d6e58] dark:border-[#23302b] dark:bg-[#0d1411] dark:text-[#34d399]">
                      <FileSearch className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="font-mono-num text-[11px] font-semibold text-[#566660] dark:text-[#7f948b]">
                      01
                    </span>
                  </div>
                  <h3 className="mt-4 text-sm font-bold tracking-[-0.015em] text-[#111916] dark:text-[#eaf2ee]">
                    Character-exact quote check
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#42524c] dark:text-[#a6b8b0]">
                    Every quote is checked word-for-word against the original message. Unverified or
                    conflicting claims downgrade to Unclear automatically.
                  </p>
                </div>

                <div className="mt-4 rounded-lg border border-[#d4e0da] bg-[#f5f7f5] px-2.5 py-2 font-mono-num text-[10px] dark:border-[#23302b] dark:bg-[#0d1411]">
                  <div className="flex items-center justify-between text-[#0d6e58] dark:text-[#34d399]">
                    <span>“March 28”</span>
                    <span>✓ Verified</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[#8a5a00] dark:text-[#fcd34d]">
                    <span>“budget $5k” (not in text)</span>
                    <span>↓ Unclear</span>
                  </div>
                </div>
              </div>
            </VelocityTiltCard>
          </ScrollReveal>

          {/* Bento Tile 4 (4 cols): 02 Reply Loop with mini diff visual */}
          <ScrollReveal delayMs={210} className="md:col-span-4">
            <VelocityTiltCard className="h-full rounded-2xl">
              <div className="paper-card flex h-full flex-col justify-between rounded-2xl p-5">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d4e0da] bg-[#f5f7f5] text-[#0d6e58] dark:border-[#23302b] dark:bg-[#0d1411] dark:text-[#34d399]">
                      <MessageSquareQuote className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="font-mono-num text-[11px] font-semibold text-[#566660] dark:text-[#7f948b]">
                      02
                    </span>
                  </div>
                  <h3 className="mt-4 text-sm font-bold tracking-[-0.015em] text-[#111916] dark:text-[#eaf2ee]">
                    Approval-gated reply loop
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#42524c] dark:text-[#a6b8b0]">
                    Paste the client’s follow-up reply, inspect Old vs Proposed diffs, protect manual
                    edits, and revert with one click.
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 rounded-lg border border-[#d4e0da] bg-[#f5f7f5] px-2.5 py-2 text-[10px] dark:border-[#23302b] dark:bg-[#0d1411]">
                  <span className="font-mono-num text-[#566660] line-through dark:text-[#7f948b]">
                    ASAP
                  </span>
                  <ArrowRight className="h-3 w-3 text-[#566660]" aria-hidden="true" />
                  <span className="font-mono-num font-semibold text-[#0d6e58] dark:text-[#34d399]">
                    June 20
                  </span>
                  <span className="ml-auto inline-flex items-center gap-1 rounded bg-[#111916] px-1.5 py-0.5 font-semibold text-[#f5f7f5] dark:bg-[#eaf2ee] dark:text-[#0d1411]">
                    <Check className="h-2.5 w-2.5" aria-hidden="true" />
                    Approve
                  </span>
                  <Undo2 className="h-3 w-3 text-[#566660]" aria-hidden="true" />
                </div>
              </div>
            </VelocityTiltCard>
          </ScrollReveal>

          {/* Bento Tile 5 (4 cols): 03 Ready-to-Send Follow-Up with mini preview */}
          <ScrollReveal delayMs={270} className="md:col-span-4">
            <VelocityTiltCard className="h-full rounded-2xl">
              <div className="paper-card flex h-full flex-col justify-between rounded-2xl p-5">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d4e0da] bg-[#f5f7f5] text-[#0d6e58] dark:border-[#23302b] dark:bg-[#0d1411] dark:text-[#34d399]">
                      <Send className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="font-mono-num text-[11px] font-semibold text-[#566660] dark:text-[#7f948b]">
                      03
                    </span>
                  </div>
                  <h3 className="mt-4 text-sm font-bold tracking-[-0.015em] text-[#111916] dark:text-[#eaf2ee]">
                    Ready-to-send client message
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#42524c] dark:text-[#a6b8b0]">
                    Switch between concise WhatsApp/Slack or formal email templates built strictly
                    from your ranked follow-up questions.
                  </p>
                </div>

                <div className="mt-4 rounded-lg border border-[#d4e0da] bg-[#f5f7f5] px-2.5 py-2 text-[10px] text-[#42524c] dark:border-[#23302b] dark:bg-[#0d1411] dark:text-[#a6b8b0]">
                  <div className="mb-1 flex items-center gap-1.5">
                    <span className="rounded bg-[#111916] px-1.5 py-0.5 text-[9px] font-semibold text-[#f5f7f5] dark:bg-[#eaf2ee] dark:text-[#0d1411]">
                      WhatsApp
                    </span>
                    <span className="rounded border border-[#c8d6cf] px-1.5 py-0.5 text-[9px] font-medium dark:border-[#23302b]">
                      Formal email
                    </span>
                  </div>
                  <p className="truncate italic">
                    “Before I send the quote, could you confirm 4 quick things?”
                  </p>
                </div>
              </div>
            </VelocityTiltCard>
          </ScrollReveal>
        </div>

        {/* Clean Editorial Bottom Strip */}
        <ScrollReveal delayMs={120}>
          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#d4e0da] bg-white px-5 py-4 dark:border-[#23302b] dark:bg-[#111815]">
            <div>
              <p className="font-editorial text-xl text-[#111916] dark:text-[#eaf2ee]">
                Have a messy client message waiting in your inbox?
              </p>
              <p className="text-xs text-[#566660] dark:text-[#7f948b]">
                Paste it above and get an honest brief in seconds.
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#c8d6cf] bg-[#f5f7f5] px-3.5 py-2 text-xs font-semibold text-[#111916] transition-colors hover:bg-[#e8efec] dark:border-[#293832] dark:bg-[#18221e] dark:text-[#eaf2ee] dark:hover:bg-[#1f2d27]"
            >
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Paste a request</span>
            </button>
          </div>
        </ScrollReveal>
      </section>
    </main>
  );
}
