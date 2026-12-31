import { AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert, ShieldCheck, Undo2 } from 'lucide-react';
import { computeReadiness } from '../lib/briefBuilder.js';
import type { BriefPoint, RequiredCheckItem } from '../types/brief.js';

interface SummaryBarProps {
  projectTitle: string;
  summary: string;
  points: BriefPoint[];
  requiredChecks: RequiredCheckItem[];
  openConflictCount: number;
  undoCount?: number;
  onUndo?: () => void;
  activeSampleId?: string | null;
  onSelectSample: (sampleId: string) => void;
}

const READINESS_STYLES = {
  ready:
    'border-[#a7f3d0] bg-[#ecfdf5] text-[#0d6e58] dark:border-[#1b4738] dark:bg-[#0d231c] dark:text-[#34d399]',
  needs:
    'border-[#eed384] bg-[#fef7e0] text-[#8a5a00] dark:border-[#5c4716] dark:bg-[#29200c] dark:text-[#fcd34d]',
  blocked:
    'border-[#f0bfc3] bg-[#fdf0f1] text-[#a8242f] dark:border-[#63252c] dark:bg-[#2c1316] dark:text-[#fca5a5]',
} as const;

export function SummaryBar({
  projectTitle,
  summary,
  points,
  requiredChecks,
  openConflictCount,
  undoCount = 0,
  onUndo,
}: SummaryBarProps) {
  const readiness = computeReadiness({ points, requiredChecks, openConflictCount });
  const ReadinessIcon =
    readiness.level === 'ready'
      ? ShieldCheck
      : readiness.level === 'needs'
        ? AlertTriangle
        : ShieldAlert;
  const confirmed = points.filter((p) => p.status === 'Confirmed').length;
  const unclear = points.filter((p) => p.status === 'Unclear').length;
  const missing = points.filter((p) => p.status === 'Missing').length;
  const total = Math.max(points.length, 1);

  const confirmedPct = (confirmed / total) * 100;
  const unclearPct = (unclear / total) * 100;
  const missingPct = (missing / total) * 100;

  return (
    <section
      aria-label="Analysis summary"
      className="paper-panel relative overflow-hidden rounded-2xl px-5 py-4"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="truncate text-xl font-bold tracking-[-0.02em] text-[#111916] sm:text-2xl dark:text-[#eaf2ee]">
              {projectTitle}
            </h1>
            <span
              role="status"
              aria-label={`Quote readiness: ${readiness.title}. ${readiness.detail}`}
              className={[
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                READINESS_STYLES[readiness.level],
              ].join(' ')}
            >
              <ReadinessIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{readiness.title}</span>
              <span className="font-mono-num hidden text-[10px] font-medium opacity-75 xl:inline">
                · {readiness.detail}
              </span>
            </span>
          </div>
          <p className="mt-1 max-w-3xl text-xs leading-relaxed text-[#42524c] dark:text-[#a6b8b0]">
            {summary}
          </p>
        </div>

        {/* Crisp tinted status stat pills + multi-step Undo */}
        <div className="flex shrink-0 flex-wrap items-center gap-2 text-xs">
          {undoCount > 0 && onUndo && (
            <button
              type="button"
              onClick={onUndo}
              title="Undo last change (Ctrl/⌘ + Z)"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#c8d6cf] bg-white px-3 py-1 text-[11px] font-semibold text-[#111916] shadow-xs transition-colors hover:bg-[#e8efec] dark:border-[#293832] dark:bg-[#18221e] dark:text-[#eaf2ee] dark:hover:bg-[#1f2d27]"
            >
              <Undo2 className="h-3 w-3 text-[#0d6e58] dark:text-[#34d399]" aria-hidden="true" />
              <span>Undo</span>
              <span className="font-mono-num text-[10px] opacity-75">({undoCount})</span>
            </button>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#bdebd5] bg-[#ecfdf5]/90 px-3 py-1 font-medium text-[#0d6e58] dark:border-[#1b4738] dark:bg-[#0d231c]/90 dark:text-[#34d399]">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Confirmed</span>
            <span className="font-mono-num ml-0.5 rounded-full bg-white/80 px-1.5 py-0.2 text-[11px] font-bold dark:bg-[#071510]/60">
              {confirmed}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#eed384] bg-[#fef7e0]/90 px-3 py-1 font-medium text-[#8a5a00] dark:border-[#5c4716] dark:bg-[#29200c]/90 dark:text-[#fcd34d]">
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Unclear</span>
            <span className="font-mono-num ml-0.5 rounded-full bg-white/80 px-1.5 py-0.2 text-[11px] font-bold dark:bg-[#1a1405]/60">
              {unclear}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f0bfc3] bg-[#fdf0f1]/90 px-3 py-1 font-medium text-[#a8242f] dark:border-[#63252c] dark:bg-[#2c1316]/90 dark:text-[#fca5a5]">
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Missing</span>
            <span className="font-mono-num ml-0.5 rounded-full bg-white/80 px-1.5 py-0.2 text-[11px] font-bold dark:bg-[#1b0b0d]/60">
              {missing}
            </span>
          </span>
        </div>
      </div>

      {/* Crisp segmented proportion bar along bottom */}
      <div
        className="absolute right-0 bottom-0 left-0 flex h-1 w-full gap-[2px] bg-[#e8efec] dark:bg-[#1a2621]"
        role="img"
        aria-label={`${confirmed} confirmed, ${unclear} unclear, ${missing} missing`}
      >
        {confirmed > 0 && (
          <div
            className="h-full bg-[#0d6e58] transition-[width] duration-400 dark:bg-[#34d399]"
            style={{ width: `${confirmedPct}%` }}
          />
        )}
        {unclear > 0 && (
          <div
            className="h-full bg-[#d9a422] transition-[width] duration-400"
            style={{ width: `${unclearPct}%` }}
          />
        )}
        {missing > 0 && (
          <div
            className="h-full bg-red-500 transition-[width] duration-400 dark:bg-[#fca5a5]"
            style={{ width: `${missingPct}%` }}
          />
        )}
      </div>
    </section>
  );
}
