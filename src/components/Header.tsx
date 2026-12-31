import { ChevronDown, History, Moon, Plus, ShieldCheck, Sun } from 'lucide-react';
import { SAMPLE_REQUESTS } from '../data/samples.js';
import { OriginMenu } from './motion/OriginMenu.js';
import { SquashToggle } from './motion/SquashToggle.js';

export interface HistorySummaryItem {
  id: string;
  title: string;
  sourceMode: 'live' | 'sample';
  confirmed: number;
  unclear: number;
  missing: number;
  timestamp: string;
}

interface HeaderProps {
  mode: 'input' | 'loading' | 'workspace';
  sourceMode: 'live' | 'sample';
  activeSampleId?: string | null;
  activeSessionId?: string | null;
  historyItems: HistorySummaryItem[];
  onSelectHistory: (id: string) => void;
  onClearHistory: () => void;
  dark: boolean;
  onToggleTheme: (nextDark: boolean) => void;
  onSelectSample: (sampleId: string) => void;
  onNewRequest: () => void;
}

const SAMPLE_DOTS: Record<string, string> = {
  'vague-bakery': 'bg-[#d9a422]',
  'detailed-saas': 'bg-emerald-500',
  'contradictory-clinic': 'bg-red-500',
};

export function Header({
  mode,
  sourceMode,
  activeSampleId,
  activeSessionId,
  historyItems,
  onSelectHistory,
  onClearHistory,
  dark,
  onToggleTheme,
  onSelectSample,
  onNewRequest,
}: HeaderProps) {
  return (
    <header className="paper-header sticky top-0 z-40">
      <div className="mx-auto flex h-15 w-full items-center justify-between gap-3 px-5 sm:px-8 lg:px-12">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onNewRequest}
            className="group flex shrink-0 cursor-pointer items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d6e58] dark:focus-visible:outline-[#34d399]"
          >
            <span className="flex h-8.5 w-8.5 items-center justify-center rounded-xl bg-gradient-to-br from-[#0d6e58] to-[#10b981] text-white shadow-[0_8px_18px_-6px_rgba(13,110,88,0.6)] transition-transform duration-200 group-hover:scale-105 dark:from-[#34d399] dark:to-[#10b981] dark:text-[#071510]">
              <ShieldCheck className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <span className="flex flex-col gap-0.5 text-left">
              <span className="text-[17px] leading-tight font-extrabold tracking-[-0.02em] text-[#111916] dark:text-[#eaf2ee]">
                Vague<span className="text-[#0d6e58] dark:text-[#34d399]">Check</span>
              </span>
              <span className="font-mono-num hidden text-[9px] leading-none font-medium tracking-[0.16em] text-[#566660] uppercase sm:inline dark:text-[#7f948b]">
                Evidence-First Briefs
              </span>
            </span>
          </button>

          {mode === 'input' && (
            <span className="font-mono-num hidden items-center gap-2 rounded-full border border-[#d4e0da] bg-white/80 px-3 py-1 text-[10px] font-semibold tracking-[0.1em] text-[#42524c] uppercase sm:inline-flex dark:border-[#23302b] dark:bg-[#111815]/85 dark:text-[#a6b8b0]">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#0d6e58] opacity-45 motion-reduce:hidden dark:bg-[#34d399]" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#0d6e58] dark:bg-[#34d399]" />
              </span>
              <span>Exact-quote checked · Zero guesswork</span>
            </span>
          )}

          {mode === 'workspace' && (
            <span
              className={[
                'font-mono-num inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase',
                sourceMode === 'live'
                  ? 'border-[#a7f3d0] bg-[#ecfdf5] text-[#0d6e58] dark:border-[#1b4738] dark:bg-[#0d231c] dark:text-[#34d399]'
                  : 'border-[#eed384] bg-[#fef7e0] text-[#8a5a00] dark:border-[#5c4716] dark:bg-[#29200c] dark:text-[#fcd34d]',
              ].join(' ')}
            >
              <span className="relative flex h-2 w-2" aria-hidden="true">
                {sourceMode === 'live' && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#0d6e58] opacity-50 motion-reduce:hidden dark:bg-[#34d399]" />
                )}
                <span
                  className={[
                    'relative inline-flex h-2 w-2 rounded-full',
                    sourceMode === 'live' ? 'bg-[#0d6e58] dark:bg-[#34d399]' : 'bg-[#d9a422]',
                  ].join(' ')}
                />
              </span>
              {sourceMode === 'live' ? 'Live' : 'Sample'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          {historyItems.length > 0 && (
            <OriginMenu
              align="right"
              ariaLabel="Saved browser history"
              menuWidthClass="w-72"
              items={[
                ...historyItems.map((item) => ({
                  id: item.id,
                  label: item.title || 'Untitled brief',
                  description: `${item.sourceMode === 'live' ? 'Live' : 'Sample'} · ${item.confirmed}C / ${item.unclear}U / ${item.missing}M · ${item.timestamp}`,
                  dotClass: item.sourceMode === 'live' ? 'bg-emerald-500' : 'bg-[#d9a422]',
                  active: mode === 'workspace' && activeSessionId === item.id,
                  onSelect: () => onSelectHistory(item.id),
                })),
                {
                  id: '__clear_history__',
                  label: 'Clear history',
                  description: 'Remove saved items from this browser',
                  dotClass: 'bg-red-500',
                  onSelect: onClearHistory,
                },
              ]}
              trigger={(props) => (
                <button
                  type="button"
                  {...props}
                  title="Saved locally in this browser"
                  className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-lg border border-[#c8d6cf] bg-white px-2.5 text-xs font-semibold text-[#111916] transition-colors hover:bg-[#e8efec] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d6e58] dark:border-[#293832] dark:bg-[#18221e] dark:text-[#eaf2ee] dark:hover:bg-[#1f2d27] dark:focus-visible:outline-[#34d399]"
                >
                  <History className="h-3.5 w-3.5 text-[#0d6e58] dark:text-[#34d399]" aria-hidden="true" />
                  <span className="hidden sm:inline">History</span>
                  <span className="font-mono-num rounded bg-[#e8efec] px-1.5 py-0.5 text-[10px] leading-none text-[#42524c] dark:bg-[#23302b] dark:text-[#a6b8b0]">
                    {historyItems.length}
                  </span>
                </button>
              )}
            />
          )}

          <OriginMenu
            align="right"
            ariaLabel="Load an example request"
            menuWidthClass="w-60"
            items={SAMPLE_REQUESTS.map((sample) => ({
              id: sample.id,
              label: sample.label,
              description: `${sample.shortDesc} · ${sample.channel}`,
              dotClass: SAMPLE_DOTS[sample.id] ?? 'bg-[#0d6e58]',
              active: mode === 'workspace' && activeSampleId === sample.id,
              onSelect: () => onSelectSample(sample.id),
            }))}
            trigger={(props) => (
              <button
                type="button"
                {...props}
                className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-lg border border-[#c8d6cf] bg-white px-3 text-xs font-semibold text-[#111916] transition-colors hover:bg-[#e8efec] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d6e58] dark:border-[#293832] dark:bg-[#18221e] dark:text-[#eaf2ee] dark:hover:bg-[#1f2d27] dark:focus-visible:outline-[#34d399]"
              >
                <span>Examples</span>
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

          {mode !== 'input' && (
            <button
              type="button"
              onClick={onNewRequest}
              className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-lg border border-[#c8d6cf] bg-white px-3 text-xs font-semibold text-[#0d6e58] transition-colors hover:bg-[#ecfdf5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d6e58] dark:border-[#293832] dark:bg-[#18221e] dark:text-[#34d399] dark:hover:bg-[#0f241d] dark:focus-visible:outline-[#34d399]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">New request</span>
            </button>
          )}

          <SquashToggle
            checked={dark}
            onChange={onToggleTheme}
            ariaLabel={dark ? 'Switch to light theme' : 'Switch to dark theme'}
            title={dark ? 'Light mode' : 'Dark mode'}
            size="sm"
            uncheckedIcon={<Sun className="h-2.5 w-2.5" />}
            checkedIcon={<Moon className="h-2.5 w-2.5" />}
          />
        </div>
      </div>
    </header>
  );
}
