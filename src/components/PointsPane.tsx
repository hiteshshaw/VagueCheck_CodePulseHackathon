import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  Pencil,
  Quote,
  X,
} from 'lucide-react';
import type {
  ActiveHighlight,
  BriefPoint,
  PointStatus,
  QuoteSource,
  RequiredCheckItem,
} from '../types/brief.js';
import { CATEGORY_META } from '../lib/constants.js';
import { isUserConfirmedWithoutQuote } from '../lib/briefBuilder.js';
import { OriginMenu } from './motion/OriginMenu.js';
import { SearchExpand } from './motion/SearchExpand.js';
import { SlidingTabBar, type TabOption } from './motion/SlidingTabBar.js';
import { StatusBadge } from './StatusBadge.js';

type FilterId = 'all' | PointStatus;

interface PointsPaneProps {
  points: BriefPoint[];
  requiredChecks: RequiredCheckItem[];
  contradictions: string[];
  manuallyEditedIds: ReadonlySet<string>;
  activeHighlight: ActiveHighlight | null;
  onHighlightQuote: (quote: string, pointId?: string, source?: QuoteSource) => void;
  onUpdatePointStatus: (id: string, nextStatus: PointStatus) => void;
  onUpdatePointText: (id: string, nextText: string) => void;
}

export function PointsPane({
  points,
  requiredChecks,
  contradictions,
  manuallyEditedIds,
  activeHighlight,
  onHighlightQuote,
  onUpdatePointStatus,
  onUpdatePointText,
}: PointsPaneProps) {
  const [filter, setFilter] = useState<FilterId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [checksOpen, setChecksOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState('');

  const counts = {
    all: points.length,
    Confirmed: points.filter((p) => p.status === 'Confirmed').length,
    Unclear: points.filter((p) => p.status === 'Unclear').length,
    Missing: points.filter((p) => p.status === 'Missing').length,
  };

  const tabOptions: TabOption<FilterId>[] = [
    { id: 'all', label: 'All', count: counts.all, tabId: 'pts-tab-all', panelId: 'pts-panel' },
    {
      id: 'Confirmed',
      label: 'Confirmed',
      count: counts.Confirmed,
      tabId: 'pts-tab-confirmed',
      panelId: 'pts-panel',
    },
    {
      id: 'Unclear',
      label: 'Unclear',
      count: counts.Unclear,
      tabId: 'pts-tab-unclear',
      panelId: 'pts-panel',
    },
    {
      id: 'Missing',
      label: 'Missing',
      count: counts.Missing,
      tabId: 'pts-tab-missing',
      panelId: 'pts-panel',
    },
  ];

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredPoints = points.filter((point) => {
    if (filter !== 'all' && point.status !== filter) return false;
    if (!normalizedQuery) return true;
    const catLabel = CATEGORY_META[point.category].label.toLowerCase();
    const catShort = CATEGORY_META[point.category].shortLabel.toLowerCase();
    return (
      point.text.toLowerCase().includes(normalizedQuery) ||
      (point.quote?.toLowerCase().includes(normalizedQuery) ?? false) ||
      catLabel.includes(normalizedQuery) ||
      catShort.includes(normalizedQuery)
    );
  });

  const startEditing = (point: BriefPoint) => {
    setEditingId(point.id);
    setDraftText(point.text);
  };

  const commitEdit = () => {
    if (!editingId) return;
    const trimmed = draftText.trim();
    if (trimmed) onUpdatePointText(editingId, trimmed);
    setEditingId(null);
    setDraftText('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraftText('');
  };

  const confirmedChecksCount = requiredChecks.filter((c) => c.status === 'Confirmed').length;

  return (
    <section
      aria-label="Extracted project points"
      className="paper-panel flex h-full flex-col overflow-hidden rounded-2xl"
    >
      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dde7e2] bg-[#f7faf8]/80 px-4 py-3 dark:border-[#21302a] dark:bg-[#101915]/80">
        <SlidingTabBar
          options={tabOptions}
          activeId={filter}
          onChange={setFilter}
          ariaLabel="Filter points by status"
          scrollable
        />
        <SearchExpand
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search wording, quote, category…"
          ariaLabel="Search extracted points"
        />
      </div>

      <div
        id="pts-panel"
        role="tabpanel"
        aria-labelledby={tabOptions.find((t) => t.id === filter)?.tabId}
        className="vc-scroll min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3.5"
      >
        {/* Contradiction banner */}
        {contradictions.length > 0 && (
          <div
            role="status"
            className="rounded-xl border border-[#f0bfc3] bg-[#fdf0f1] p-3.5 text-[13px] text-[#a8242f] dark:border-[#63252c] dark:bg-[#2c1316] dark:text-[#fca5a5]"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-bold">
                  {contradictions.length === 1
                    ? 'Contradiction detected'
                    : `${contradictions.length} contradictions detected`}
                </p>
                {contradictions.map((c, idx) => (
                  <p key={idx} className="leading-relaxed opacity-95">
                    {c}
                  </p>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Collapsible 5-area completeness check */}
        <div className="rounded-xl border border-[#d4e0da] bg-[#f5f7f5] dark:border-[#23302b] dark:bg-[#0d1411]">
          <button
            type="button"
            onClick={() => setChecksOpen((prev) => !prev)}
            aria-expanded={checksOpen}
            aria-controls="five-area-check-list"
            className="flex w-full cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-left text-[13.5px] font-semibold text-[#111916] dark:text-[#eaf2ee]"
          >
            <span className="inline-flex min-w-0 items-center gap-1.5">
              {checksOpen ? (
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#566660] dark:text-[#7f948b]" aria-hidden="true" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#566660] dark:text-[#7f948b]" aria-hidden="true" />
              )}
              <span className="truncate">5-area completeness check</span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-2">
              <span className="hidden items-center gap-1 sm:inline-flex" aria-hidden="true">
                {requiredChecks.map((c) => (
                  <span
                    key={c.key}
                    className={[
                      'h-2 w-2 rounded-full',
                      c.status === 'Confirmed'
                        ? 'bg-emerald-500 dark:bg-[#34d399]'
                        : c.status === 'Unclear'
                          ? 'bg-[#d9a422]'
                          : 'bg-red-500 dark:bg-[#fca5a5]',
                    ].join(' ')}
                  />
                ))}
              </span>
              <span className="font-mono-num rounded-full border border-[#c8d6cf] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#42524c] dark:border-[#293832] dark:bg-[#18221e] dark:text-[#a6b8b0]">
                {confirmedChecksCount}/5 confirmed
              </span>
            </span>
          </button>

          {checksOpen && (
            <ul
              id="five-area-check-list"
              className="animate-accordion-in divide-y divide-[#d4e0da] border-t border-[#d4e0da] dark:divide-[#23302b] dark:border-[#23302b]"
            >
              {requiredChecks.map((check) => (
                <li key={check.key} className="flex items-start justify-between gap-3 px-3.5 py-2.5 text-[13px]">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#111916] dark:text-[#eaf2ee]">{check.label}</p>
                    <p className="mt-0.5 text-xs leading-snug text-[#42524c] dark:text-[#a6b8b0]">
                      {check.detail}
                    </p>
                    {check.evidenceQuote && check.updatedByReply && (
                      <button
                        type="button"
                        onClick={() => onHighlightQuote(check.evidenceQuote!, undefined, 'reply')}
                        className="mt-1 inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#8a5a00] hover:underline dark:text-[#fcd34d]"
                      >
                        <Quote className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span className="max-w-[260px] truncate">“{check.evidenceQuote}”</span>
                      </button>
                    )}
                    {check.evidenceQuote && !check.updatedByReply && (
                      <button
                        type="button"
                        onClick={() => onHighlightQuote(check.evidenceQuote!)}
                        className="mt-1 inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#0d6e58] hover:underline dark:text-[#34d399]"
                      >
                        <Quote className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span className="max-w-[260px] truncate">“{check.evidenceQuote}”</span>
                      </button>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <StatusBadge status={check.status} size="xs" />
                    {check.updatedByReply && (
                      <span className="font-mono-num rounded border border-[#eed384] bg-[#fef7e0] px-1.5 py-0.5 text-[9px] font-semibold text-[#8a5a00] dark:border-[#5c4716] dark:bg-[#29200c] dark:text-[#fcd34d]">
                        Updated by reply
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Empty states */}
        {filteredPoints.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#c5d4cd] bg-[#f5f7f5] px-4 py-8 text-center dark:border-[#293832] dark:bg-[#0d1411]">
            {normalizedQuery ? (
              <>
                <p className="text-sm font-semibold text-[#111916] dark:text-[#eaf2ee]">
                  No points match “{searchQuery}”
                </p>
                <p className="mt-1 text-xs text-[#566660] dark:text-[#7f948b]">
                  Try another keyword, quote phrase, or category name.
                </p>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="mt-3 cursor-pointer rounded-lg border border-[#c8d6cf] bg-white px-3 py-1.5 text-xs font-semibold text-[#0d6e58] hover:bg-[#e8efec] dark:border-[#293832] dark:bg-[#18221e] dark:text-[#34d399]"
                >
                  Clear search
                </button>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-[#111916] dark:text-[#eaf2ee]">
                  No {filter === 'all' ? '' : `${filter} `}points found
                </p>
                <p className="mt-1 text-xs text-[#566660] dark:text-[#7f948b]">
                  Switch tabs above to inspect the other categories.
                </p>
              </>
            )}
          </div>
        ) : (
          filteredPoints.map((point, index) => {
            const isEditing = editingId === point.id;
            const isManual = manuallyEditedIds.has(point.id);
            const userConfirmedNoQuote = isUserConfirmedWithoutQuote(point);
            const isHighlighted = activeHighlight?.pointId === point.id;

            const statusDot =
              point.status === 'Confirmed'
                ? 'bg-emerald-500 dark:bg-[#34d399]'
                : point.status === 'Unclear'
                  ? 'bg-[#d9a422]'
                  : 'bg-red-500 dark:bg-[#fca5a5]';

            return (
              <article
                key={`${filter}-${point.id}`}
                style={{ animationDelay: `${Math.min(index * 32, 240)}ms` }}
                className={[
                  'animate-card-in rounded-xl border border-[#dce7e1] bg-white p-3.5 shadow-[0_1px_2px_rgba(16,42,33,0.04)] transition-all duration-200 hover:border-[#0d6e58]/35 hover:shadow-[0_8px_22px_-12px_rgba(13,110,88,0.22)] dark:border-[#21302a] dark:bg-[#121c18] dark:shadow-none dark:hover:border-[#34d399]/35 dark:hover:bg-[#15211c]',
                  isHighlighted
                    ? 'ring-2 ring-[#0d6e58]/55 dark:ring-[#34d399]/55'
                    : '',
                ].join(' ')}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono-num inline-flex items-center gap-1.5 rounded-md bg-[#eef5f1] px-2 py-0.5 text-[11px] font-semibold tracking-wider text-[#334841] uppercase dark:bg-[#182620] dark:text-[#98b4a8]">
                      <span className={`h-1.5 w-1.5 rounded-full ${statusDot}`} aria-hidden="true" />
                      {CATEGORY_META[point.category].shortLabel}
                    </span>
                    {isManual && (
                      <span className="rounded-full bg-[#ecfdf5] px-2 py-0.5 text-[11px] font-semibold text-[#0d6e58] dark:bg-[#0d231c] dark:text-[#34d399]">
                        Edited
                      </span>
                    )}
                    {point.quoteSource === 'reply' && (
                      <span className="font-mono-num rounded-full bg-[#fef7e0] px-2 py-0.5 text-[11px] font-semibold text-[#8a5a00] dark:bg-[#29200c] dark:text-[#fcd34d]">
                        From reply
                      </span>
                    )}
                  </div>

                  {/* OriginMenu status picker */}
                  <OriginMenu
                    align="right"
                    ariaLabel={`Change status for ${point.text}`}
                    menuWidthClass="w-44"
                    items={[
                      {
                        id: 'Confirmed',
                        label: 'Confirmed',
                        description: 'Include in brief',
                        dotClass: 'bg-[#0d6e58]',
                        active: point.status === 'Confirmed',
                        onSelect: () => onUpdatePointStatus(point.id, 'Confirmed'),
                      },
                      {
                        id: 'Unclear',
                        label: 'Unclear',
                        description: 'Needs clarification',
                        dotClass: 'bg-[#d9a422]',
                        active: point.status === 'Unclear',
                        onSelect: () => onUpdatePointStatus(point.id, 'Unclear'),
                      },
                      {
                        id: 'Missing',
                        label: 'Missing',
                        description: 'Not in request',
                        dotClass: 'bg-red-500',
                        active: point.status === 'Missing',
                        onSelect: () => onUpdatePointStatus(point.id, 'Missing'),
                      },
                    ]}
                    trigger={(props) => (
                      <button
                        type="button"
                        {...props}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d6e58] dark:focus-visible:outline-[#34d399]"
                        title="Click to change status"
                      >
                        <StatusBadge status={point.status} size="xs" />
                        <ChevronDown
                          className={[
                            'h-3 w-3 text-[#566660] transition-transform duration-200 dark:text-[#7f948b]',
                            props.open ? 'rotate-180' : '',
                          ].join(' ')}
                          aria-hidden="true"
                        />
                      </button>
                    )}
                  />
                </div>

                {/* Wording / inline editor */}
                {isEditing ? (
                  <div className="mt-2.5 space-y-2">
                    <textarea
                      value={draftText}
                      onChange={(e) => setDraftText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          commitEdit();
                        } else if (e.key === 'Escape') {
                          e.preventDefault();
                          cancelEdit();
                        }
                      }}
                      rows={2}
                      autoFocus
                      className="w-full resize-none rounded-lg border border-[#0d6e58] bg-white p-2 text-xs leading-relaxed text-[#111916] outline-none dark:border-[#34d399] dark:bg-[#0d1411] dark:text-[#eaf2ee]"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono-num text-[10px] text-[#566660] dark:text-[#7f948b]">
                        Enter to save · Esc to cancel
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={cancelEdit}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#c8d6cf] px-2.5 py-1 text-[11px] font-medium text-[#42524c] hover:bg-[#e8efec] dark:border-[#293832] dark:text-[#a6b8b0]"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={commitEdit}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#0d6e58] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0b5847] dark:bg-[#34d399] dark:text-[#071510]"
                        >
                          <Check className="h-3 w-3" aria-hidden="true" />
                          Save
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-2.5 flex items-start justify-between gap-2">
                    <p className="text-[15px] leading-snug font-medium text-[#111916] dark:text-[#eaf2ee]">
                      {point.text}
                    </p>
                    <button
                      type="button"
                      onClick={() => startEditing(point)}
                      aria-label={`Edit point wording: ${point.text}`}
                      title="Edit wording"
                      className="shrink-0 cursor-pointer rounded-lg p-1 text-[#566660] transition-colors hover:bg-[#e8efec] hover:text-[#111916] dark:text-[#7f948b] dark:hover:bg-[#1f2d27] dark:hover:text-[#eaf2ee]"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {userConfirmedNoQuote && (
                  <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#eed384] bg-[#fef7e0] px-2.5 py-1 text-xs font-semibold text-[#8a5a00] dark:border-[#5c4716] dark:bg-[#29200c] dark:text-[#fcd34d]">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Confirmed by user, not in request</span>
                  </div>
                )}

                {point.quote && (
                  <div className="mt-2.5">
                    {point.quoteSource === 'reply' ? (
                      <button
                        type="button"
                        onClick={() => onHighlightQuote(point.quote!, point.id, 'reply')}
                        className="flex w-full cursor-pointer items-start gap-2 rounded-lg border border-[#eed384]/80 bg-[#fef7e0]/60 px-3 py-2 text-left text-[13px] leading-relaxed text-[#6c4800] transition-colors hover:border-[#d9a422] hover:bg-[#fef7e0] dark:border-[#5c4716] dark:bg-[#241c0a]/80 dark:text-[#fcd34d]/90 dark:hover:border-[#fcd34d] dark:hover:bg-[#2c220c]"
                      >
                        <Quote className="mt-1 h-3.5 w-3.5 shrink-0 text-[#8a5a00] dark:text-[#fcd34d]" aria-hidden="true" />
                        <span>“{point.quote}”</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onHighlightQuote(point.quote!, point.id, 'request')}
                        className="flex w-full cursor-pointer items-start gap-2 rounded-lg border border-[#e0ebe5] bg-[#f6faf7] px-3 py-2 text-left text-[13px] leading-relaxed text-[#42524c] transition-colors hover:border-[#0d6e58]/40 hover:bg-[#ecfdf5]/75 hover:text-[#08392f] dark:border-[#1e2d27] dark:bg-[#0c1411] dark:text-[#98b0a5] dark:hover:border-[#34d399]/40 dark:hover:bg-[#0f221b] dark:hover:text-[#d1fae5]"
                      >
                        <Quote className="mt-1 h-3.5 w-3.5 shrink-0 text-[#0d6e58]/75 dark:text-[#34d399]/75" aria-hidden="true" />
                        <span>“{point.quote}”</span>
                      </button>
                    )}
                  </div>
                )}

                {point.note && (
                  <p className="mt-2 text-xs leading-relaxed text-[#566660] dark:text-[#7f948b]">
                    {point.note}
                  </p>
                )}
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
