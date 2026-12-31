import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { ActiveHighlight, AppliedReply, VagueTerm } from '../types/brief.js';
import { segmentSourceText } from '../lib/quotes.js';
import { CopyButton } from './CopyButton.js';
import { SquashToggle } from './motion/SquashToggle.js';

interface SourcePaneProps {
  sourceText: string;
  appliedReplies?: AppliedReply[];
  channelLabel?: string;
  vagueTerms: VagueTerm[];
  highlightVague: boolean;
  onToggleHighlightVague: (next: boolean) => void;
  activeHighlight: ActiveHighlight | null;
  onClearHighlight: () => void;
}

export function SourcePane({
  sourceText,
  appliedReplies = [],
  channelLabel = 'Client message',
  vagueTerms,
  highlightVague,
  onToggleHighlightVague,
  activeHighlight,
  onClearHighlight,
}: SourcePaneProps) {
  const [selectedVague, setSelectedVague] = useState<VagueTerm | null>(null);
  const firstMatchRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (activeHighlight?.quote && firstMatchRef.current) {
      firstMatchRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeHighlight?.quote, activeHighlight?.source]);

  const highlightInRequest = activeHighlight?.source !== 'reply';
  const segments = segmentSourceText(sourceText, {
    activeQuote: highlightInRequest ? activeHighlight?.quote ?? null : null,
    vagueTerms,
    highlightVague,
  });

  let assignedMatchRef = false;

  return (
    <section
      aria-label="Original client request"
      className="paper-panel flex h-full flex-col overflow-hidden rounded-2xl"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[#dde7e2] bg-[#f7faf8]/80 px-4 py-3.5 dark:border-[#21302a] dark:bg-[#101915]/80">
        <div>
          <h2 className="text-sm font-bold tracking-[-0.01em] text-[#111916] dark:text-[#eaf2ee]">
            Original request
          </h2>
          <p className="text-[11px] text-[#566660] dark:text-[#7f948b]">
            Verbatim text · click quotes to highlight
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="font-mono-num text-[11px] font-medium whitespace-nowrap text-[#42524c] dark:text-[#a6b8b0]">
            Vague ({vagueTerms.length})
          </span>
          <SquashToggle
            size="sm"
            checked={highlightVague}
            onChange={onToggleHighlightVague}
            ariaLabel="Toggle vague-word highlights"
          />
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col p-4">
      {activeHighlight && (
        <div className="mb-3 flex items-start justify-between gap-2 rounded-xl border border-[#0d6e58]/30 bg-[#ecfdf5] px-3 py-2 text-[11px] text-[#08392f] dark:border-[#34d399]/35 dark:bg-[#0f241d] dark:text-[#a7f3d0]">
          <span className="min-w-0 leading-snug">
            <span className="font-semibold">Highlighted:</span> “
            {activeHighlight.quote.length > 90
              ? `${activeHighlight.quote.slice(0, 90)}…`
              : activeHighlight.quote}
            ”{' '}
            <span className="font-mono-num text-[10px] opacity-75">(Esc to clear)</span>
          </span>
          <button
            type="button"
            onClick={onClearHighlight}
            aria-label="Clear quote highlight"
            className="shrink-0 cursor-pointer rounded p-0.5 hover:bg-black/10 dark:hover:bg-white/10"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="vc-scroll min-h-0 flex-1 space-y-4 overflow-y-auto pr-0.5">
        <div className="rounded-xl border border-[#e0ebe5] bg-[#f7faf8]/80 p-3.5 text-[13px] leading-[1.78] whitespace-pre-wrap text-[#111916] dark:border-[#1f2e28] dark:bg-[#0c1411]/85 dark:text-[#eaf2ee]">
          {segments.map((seg, idx) => {
            if (seg.isQuoteMatch) {
              const refProp = !assignedMatchRef
                ? (el: HTMLElement | null) => {
                    firstMatchRef.current = el;
                  }
                : undefined;
              assignedMatchRef = true;
              return (
                <mark
                  key={idx}
                  ref={refProp}
                  className="animate-quote-pulse rounded bg-[#d1fae5] px-0.5 text-[#08392f] ring-1 ring-[#0d6e58]/50 dark:bg-[#113328] dark:text-[#d1fae5] dark:ring-[#34d399]/60"
                >
                  {seg.text}
                </mark>
              );
            }

            if (seg.isVagueMatch && seg.vagueTerm) {
              const term = seg.vagueTerm;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedVague(term)}
                  title={term.reason}
                  className="inline cursor-pointer rounded bg-[#fef7e0] px-0.5 text-left text-[#8a5a00] underline decoration-[#d9a422] decoration-2 underline-offset-2 transition-colors hover:bg-[#fbeeb9] dark:bg-[#29200c] dark:text-[#fcd34d] dark:hover:bg-[#3a2d10]"
                >
                  {seg.text}
                </button>
              );
            }

            return <span key={idx}>{seg.text}</span>;
          })}
        </div>

        {appliedReplies.length > 0 && (
          <div className="space-y-3 border-t border-[#d4e0da] pt-3 dark:border-[#23302b]">
            <p className="font-mono-num text-[10px] font-semibold tracking-wider text-[#566660] uppercase dark:text-[#7f948b]">
              Client replies ({appliedReplies.length})
            </p>
            {appliedReplies.map((reply, rIdx) => {
              const replySegments = segmentSourceText(reply.text, {
                activeQuote:
                  activeHighlight?.source === 'reply' ? activeHighlight.quote : null,
                highlightVague: false,
              });
              return (
                <div
                  key={reply.id}
                  className="border-l-2 border-[#d9a422]/65 pl-3 text-[12.5px] leading-[1.7] dark:border-[#fcd34d]/60"
                >
                  <p className="font-mono-num mb-1 text-[10px] font-semibold text-[#8a5a00] dark:text-[#fcd34d]">
                    Reply #{rIdx + 1} · {reply.timestamp}
                  </p>
                  <div>
                    {replySegments.map((seg, sIdx) => {
                      if (seg.isQuoteMatch) {
                        const refProp = !assignedMatchRef
                          ? (el: HTMLElement | null) => {
                              firstMatchRef.current = el;
                            }
                          : undefined;
                        assignedMatchRef = true;
                        return (
                          <mark
                            key={sIdx}
                            ref={refProp}
                            className="animate-quote-pulse rounded bg-[#fef7e0] px-0.5 text-[#715000] ring-1 ring-[#d9a422]/70 dark:bg-[#3a2d10] dark:text-[#fef3c7] dark:ring-[#fcd34d]/70"
                          >
                            {seg.text}
                          </mark>
                        );
                      }
                      return <span key={sIdx}>{seg.text}</span>;
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {selectedVague && (
        <div className="mt-3 rounded-xl border border-[#eed384] bg-[#fef7e0] p-3 text-xs text-[#8a5a00] dark:border-[#5c4716] dark:bg-[#29200c] dark:text-[#fcd34d]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-bold">“{selectedVague.term}”</p>
              <p className="mt-0.5 leading-snug opacity-95">{selectedVague.reason}</p>
              <p className="mt-1.5 font-medium">Ask: {selectedVague.questionHint}</p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedVague(null)}
              aria-label="Close vague term hint"
              className="cursor-pointer rounded p-0.5 hover:bg-black/10"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {vagueTerms.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Detected vague terms">
          {vagueTerms.map((term) => {
            const active = selectedVague?.id === term.id;
            return (
              <button
                key={term.id}
                type="button"
                onClick={() => setSelectedVague(active ? null : term)}
                className={[
                  'cursor-pointer rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors',
                  active
                    ? 'border-[#d9a422] bg-[#d9a422] text-[#111916]'
                    : 'border-[#eed384] bg-[#fef7e0] text-[#8a5a00] hover:bg-[#fbeeb9] dark:border-[#5c4716] dark:bg-[#29200c] dark:text-[#fcd34d]',
                ].join(' ')}
              >
                {term.term}
              </button>
            );
          })}
        </div>
      )}

      </div>

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#dde7e2] bg-[#f7faf8]/80 px-4 py-2.5 text-[11px] text-[#566660] dark:border-[#21302a] dark:bg-[#101915]/80 dark:text-[#7f948b]">
        <span className="rounded-md border border-[#d4e0da] bg-white px-2 py-0.5 text-[10.5px] font-medium text-[#42524c] dark:border-[#23302b] dark:bg-[#141e1a] dark:text-[#a6b8b0]">
          {channelLabel}
        </span>
        <div className="flex items-center gap-2">
          <span className="font-mono-num">{sourceText.length.toLocaleString()} chars</span>
          <CopyButton text={sourceText} label="Copy" size="xs" />
        </div>
      </div>
    </section>
  );
}
