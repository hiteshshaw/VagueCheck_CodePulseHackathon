import { useState } from 'react';
import {
  AlertTriangle,
  CheckSquare,
  FileText,
  HelpCircle,
  MessageSquarePlus,
  Quote,
  Send,
} from 'lucide-react';
import type {
  BriefPoint,
  ClientQuestion,
  ConflictChoice,
  QuoteSource,
  ReplyAnalysisResult,
} from '../types/brief.js';
import { TBC_TEXT, USER_CONFIRMED_MARKER } from '../lib/constants.js';
import {
  buildChecklistItems,
  buildConfirmedBriefSections,
  formatBriefAsText,
  formatChecklistAsText,
  formatClientMessage,
  formatQuestionsAsText,
  isUserConfirmedWithoutQuote,
  sortQuestions,
  type ClientMessageTone,
} from '../lib/briefBuilder.js';
import { CopyButton } from './CopyButton.js';
import { ReplyPanel } from './ReplyPanel.js';
import { SlidingTabBar, type TabOption } from './motion/SlidingTabBar.js';

export type RightTabId = 'brief' | 'checklist' | 'questions' | 'reply';

interface RightPaneProps {
  activeTab: RightTabId;
  onTabChange: (tab: RightTabId) => void;
  title: string;
  onTitleChange: (next: string) => void;
  summary: string;
  onSummaryChange: (next: string) => void;
  extraNotes: string;
  onExtraNotesChange: (next: string) => void;
  points: BriefPoint[];
  questions: ClientQuestion[];
  checkedIds: ReadonlySet<string>;
  onToggleChecked: (id: string) => void;
  onHighlightQuote: (quote: string, pointId?: string, source?: QuoteSource) => void;
  replyText: string;
  onReplyTextChange: (next: string) => void;
  onProposeUpdates: () => void;
  sampleReplyText?: string | null;
  replyLoading: boolean;
  replyError: { message: string; status?: number } | null;
  replyProposal: ReplyAnalysisResult | null;
  manuallyEditedIds: ReadonlySet<string>;
  canUndo: boolean;
  undoMessage?: string | null;
  onUndo: () => void;
  onApplyApproved: (params: {
    approvedIds: Set<string>;
    allowOverwriteIds: Set<string>;
    conflictChoices: Record<string, ConflictChoice>;
  }) => void;
}

const PRIORITY_STYLES: Record<string, string> = {
  High: 'border-[#f0bfc3] bg-[#fdf0f1] text-[#a8242f] dark:border-[#63252c] dark:bg-[#2c1316] dark:text-[#fca5a5]',
  Medium:
    'border-[#eed384] bg-[#fef7e0] text-[#8a5a00] dark:border-[#5c4716] dark:bg-[#29200c] dark:text-[#fcd34d]',
  Low: 'border-[#d4e0da] bg-[#f5f7f5] text-[#42524c] dark:border-[#23302b] dark:bg-[#18221e] dark:text-[#a6b8b0]',
};

export function RightPane({
  activeTab,
  onTabChange,
  title,
  onTitleChange,
  summary,
  onSummaryChange,
  extraNotes,
  onExtraNotesChange,
  points,
  questions,
  checkedIds,
  onToggleChecked,
  onHighlightQuote,
  replyText,
  onReplyTextChange,
  onProposeUpdates,
  sampleReplyText,
  replyLoading,
  replyError,
  replyProposal,
  manuallyEditedIds,
  canUndo,
  undoMessage,
  onUndo,
  onApplyApproved,
}: RightPaneProps) {
  const briefSections = buildConfirmedBriefSections(points);
  const checklistItems = buildChecklistItems(points);
  const orderedQuestions = sortQuestions(questions);
  const completedCount = checklistItems.filter((item) => checkedIds.has(item.id)).length;
  const [messageTone, setMessageTone] = useState<ClientMessageTone>('chat');
  const clientMessage = formatClientMessage({
    title,
    questions: orderedQuestions,
    tone: messageTone,
  });
  const messageTabs: TabOption<ClientMessageTone>[] = [
    { id: 'chat', label: 'WhatsApp / Slack', tabId: 'rp-msg-tab-chat', panelId: 'rp-msg-panel' },
    { id: 'email', label: 'Formal email', tabId: 'rp-msg-tab-email', panelId: 'rp-msg-panel' },
  ];

  const tabs: TabOption<RightTabId>[] = [
    {
      id: 'brief',
      label: 'Brief',
      icon: <FileText className="h-3.5 w-3.5" aria-hidden="true" />,
      tabId: 'rp-tab-brief',
      panelId: 'rp-panel-brief',
    },
    {
      id: 'checklist',
      label: 'Checklist',
      count: checklistItems.length,
      icon: <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />,
      tabId: 'rp-tab-checklist',
      panelId: 'rp-panel-checklist',
    },
    {
      id: 'questions',
      label: 'Questions',
      count: orderedQuestions.length,
      icon: <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />,
      tabId: 'rp-tab-questions',
      panelId: 'rp-panel-questions',
    },
    {
      id: 'reply',
      label: 'Reply',
      icon: <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />,
      tabId: 'rp-tab-reply',
      panelId: 'rp-panel-reply',
    },
  ];

  const briefPlainText = formatBriefAsText({ title, summary, extraNotes, points });
  const checklistPlainText = formatChecklistAsText({ title, points, checkedIds });
  const questionsPlainText = formatQuestionsAsText({ title, questions: orderedQuestions });

  return (
    <section
      aria-label="Brief, checklist, questions, and reply loop"
      className="paper-panel flex h-full flex-col overflow-hidden rounded-2xl"
    >
      <div className="border-b border-[#dde7e2] bg-[#f7faf8]/80 px-4 py-3 dark:border-[#21302a] dark:bg-[#101915]/80">
        <SlidingTabBar
          options={tabs}
          activeId={activeTab}
          onChange={onTabChange}
          ariaLabel="Output views"
          scrollable
          fullWidth
        />
      </div>

      <div className="vc-scroll min-h-0 flex-1 overflow-y-auto px-4 py-3.5">
        {/* Brief */}
        {activeTab === 'brief' && (
          <div id="rp-panel-brief" role="tabpanel" aria-labelledby="rp-tab-brief" className="animate-card-in space-y-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-[#566660] dark:text-[#7f948b]">
                Confirmed points only · open areas stay “{TBC_TEXT}”
              </p>
              <CopyButton text={briefPlainText} label="Copy brief" size="xs" />
            </div>

            {checklistItems.length === 0 && (
              <div className="flex items-start gap-2 rounded-xl border border-[#eed384] bg-[#fef7e0] px-3 py-2.5 text-xs text-[#8a5a00] dark:border-[#5c4716] dark:bg-[#29200c] dark:text-[#fcd34d]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  <span className="font-semibold">0 confirmed facts yet</span> — send the follow-up
                  questions to the client before quoting.
                </span>
              </div>
            )}

            <div className="space-y-2.5 rounded-xl border border-[#e0ebe5] bg-[#f7faf8]/75 p-3.5 dark:border-[#1f2e28] dark:bg-[#0c1411]/80">
              <div>
                <label
                  htmlFor="brief-title-input"
                  className="mb-0.5 block font-mono-num text-[11px] font-semibold tracking-wider text-[#566660] uppercase dark:text-[#7f948b]"
                >
                  Project title
                </label>
                <input
                  id="brief-title-input"
                  type="text"
                  value={title}
                  onChange={(e) => onTitleChange(e.target.value)}
                  className="w-full rounded-lg border border-transparent bg-transparent px-1.5 py-1 text-base font-bold text-[#111916] transition-colors outline-none hover:bg-white/80 focus:border-[#0d6e58] focus:bg-white dark:text-[#eaf2ee] dark:hover:bg-[#141e1a] dark:focus:border-[#34d399] dark:focus:bg-[#0a100e]"
                />
              </div>

              <div>
                <label
                  htmlFor="brief-summary-input"
                  className="mb-0.5 block font-mono-num text-[11px] font-semibold tracking-wider text-[#566660] uppercase dark:text-[#7f948b]"
                >
                  Summary
                </label>
                <textarea
                  id="brief-summary-input"
                  value={summary}
                  onChange={(e) => onSummaryChange(e.target.value)}
                  rows={2}
                  className="w-full resize-none rounded-lg border border-transparent bg-transparent px-1.5 py-1 text-[13.5px] leading-relaxed text-[#42524c] transition-colors outline-none hover:bg-white/80 focus:border-[#0d6e58] focus:bg-white dark:text-[#a6b8b0] dark:hover:bg-[#141e1a] dark:focus:border-[#34d399] dark:focus:bg-[#0a100e]"
                />
              </div>
            </div>

            <div className="divide-y divide-[#e2ece7] dark:divide-[#1f2e28]">
              {briefSections.map((section) => (
                <div key={section.category} className="py-3.5 first:pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="inline-flex items-center gap-2 text-sm font-bold text-[#111916] dark:text-[#eaf2ee]">
                      <span
                        className={[
                          'h-2 w-2 rounded-full',
                          section.isTbc
                            ? 'bg-[#d9a422]'
                            : 'bg-[#0d6e58] dark:bg-[#34d399]',
                        ].join(' ')}
                        aria-hidden="true"
                      />
                      <span>{section.label}</span>
                    </h3>
                    {section.isTbc ? (
                      <span className="rounded-full bg-[#fef7e0] px-2.5 py-0.5 text-[11px] font-semibold text-[#8a5a00] dark:bg-[#29200c] dark:text-[#fcd34d]">
                        {TBC_TEXT}
                      </span>
                    ) : (
                      <span className="font-mono-num rounded-full bg-[#eef5f1] px-2 py-0.5 text-[11px] font-semibold text-[#0d6e58] dark:bg-[#16251f] dark:text-[#34d399]">
                        {section.items.length}
                      </span>
                    )}
                  </div>

                  {!section.isTbc && (
                    <ul className="mt-2 space-y-2 pl-4 text-[13.5px] text-[#374842] dark:text-[#a6b8b0]">
                      {section.items.map((item) => (
                        <li key={item.id} className="relative leading-relaxed">
                          <span
                            className="absolute top-[9px] -left-3 h-1.5 w-1.5 rounded-full bg-[#0d6e58]/60 dark:bg-[#34d399]/60"
                            aria-hidden="true"
                          />
                          <span>{item.text}</span>
                          {isUserConfirmedWithoutQuote(item) && (
                            <span className="ml-1.5 inline-flex items-center gap-1 rounded bg-[#fef7e0] px-1.5 py-0.5 text-[11px] font-semibold text-[#8a5a00] dark:bg-[#29200c] dark:text-[#fcd34d]">
                              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                              {USER_CONFIRMED_MARKER}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>

            <div>
              <label
                htmlFor="brief-notes-input"
                className="mb-1.5 block text-xs font-semibold text-[#42524c] dark:text-[#a6b8b0]"
              >
                Extra notes (optional)
              </label>
              <textarea
                id="brief-notes-input"
                value={extraNotes}
                onChange={(e) => onExtraNotesChange(e.target.value)}
                rows={2}
                placeholder="Add assumptions or payment notes before copying…"
                className="w-full resize-y rounded-xl border border-[#d4e0da] bg-[#f5f7f5] px-3 py-2 text-[13.5px] leading-relaxed text-[#111916] placeholder-[#566660]/70 outline-none focus:border-[#0d6e58] focus:bg-white dark:border-[#23302b] dark:bg-[#0d1411] dark:text-[#eaf2ee] dark:placeholder-[#7f948b]/70 dark:focus:border-[#34d399] dark:focus:bg-[#0a100e]"
              />
            </div>
          </div>
        )}

        {/* Checklist */}
        {activeTab === 'checklist' && (
          <div
            id="rp-panel-checklist"
            role="tabpanel"
            aria-labelledby="rp-tab-checklist"
            className="animate-card-in space-y-3"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-num text-[13px] font-semibold text-[#0d6e58] dark:text-[#34d399]">
                  {completedCount} / {checklistItems.length} complete
                </span>
                <CopyButton text={checklistPlainText} label="Copy checklist" size="xs" />
              </div>
              {checklistItems.length > 0 && (
                <div
                  className="h-1.5 w-full overflow-hidden rounded-full bg-[#e8efec] dark:bg-[#1a2621]"
                  aria-hidden="true"
                >
                  <div
                    className="h-full rounded-full bg-[#0d6e58] transition-[width] duration-300 dark:bg-[#34d399]"
                    style={{
                      width: `${Math.round((completedCount / checklistItems.length) * 100)}%`,
                    }}
                  />
                </div>
              )}
            </div>

            {checklistItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#c5d4cd] p-5 text-center text-xs text-[#566660] dark:border-[#23302b] dark:text-[#7f948b]">
                <p className="font-semibold text-[#111916] dark:text-[#eaf2ee]">{TBC_TEXT}</p>
                <p className="mt-1">
                  Only Confirmed points appear in the checklist. Confirm points or paste a client
                  reply first.
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                {checklistItems.map((item) => {
                  const checked = checkedIds.has(item.id);
                  return (
                    <li key={item.id}>
                      <label className="paper-card flex cursor-pointer items-start gap-2.5 rounded-xl p-3 text-[13.5px]">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onToggleChecked(item.id)}
                          className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded accent-[#0d6e58] dark:accent-[#34d399]"
                        />
                        <span className="min-w-0 flex-1">
                          <span
                            className={[
                              'block leading-snug',
                              checked
                                ? 'text-[#566660] line-through dark:text-[#7f948b]'
                                : 'font-medium text-[#111916] dark:text-[#eaf2ee]',
                            ].join(' ')}
                          >
                            {item.text}
                          </span>
                          {isUserConfirmedWithoutQuote(item) && (
                            <span className="mt-1 inline-flex items-center gap-1 rounded border border-[#eed384] bg-[#fef7e0] px-1.5 py-0.5 text-[10px] font-semibold text-[#8a5a00] dark:border-[#5c4716] dark:bg-[#29200c] dark:text-[#fcd34d]">
                              <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                              {USER_CONFIRMED_MARKER}
                            </span>
                          )}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {/* Questions */}
        {activeTab === 'questions' && (
          <div
            id="rp-panel-questions"
            role="tabpanel"
            aria-labelledby="rp-tab-questions"
            className="animate-card-in space-y-3"
          >
            {/* Paste-ready client follow-up message */}
            <div className="space-y-2 rounded-xl border border-[#d4e0da] bg-[#f5f7f5] p-3 dark:border-[#23302b] dark:bg-[#0d1411]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-1.5 text-sm font-bold text-[#111916] dark:text-[#eaf2ee]">
                  <Send className="h-4 w-4 text-[#0d6e58] dark:text-[#34d399]" aria-hidden="true" />
                  Ready-to-send message
                </h3>
                <SlidingTabBar
                  options={messageTabs}
                  activeId={messageTone}
                  onChange={setMessageTone}
                  ariaLabel="Message style"
                />
              </div>
              <div
                id="rp-msg-panel"
                role="tabpanel"
                aria-labelledby={`rp-msg-tab-${messageTone}`}
              >
                <textarea
                  readOnly
                  value={clientMessage}
                  rows={messageTone === 'chat' ? 6 : 9}
                  aria-label="Client follow-up message preview"
                  className="vc-scroll w-full resize-y rounded-lg border border-[#d4e0da] bg-white p-3 text-[13px] leading-relaxed text-[#111916] outline-none dark:border-[#23302b] dark:bg-[#111815] dark:text-[#eaf2ee]"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-[#566660] dark:text-[#7f948b]">
                  Built only from the questions below. Replace [placeholders] before sending.
                </span>
                <CopyButton text={clientMessage} label="Copy message" size="xs" />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="font-mono-num text-[13px] font-semibold text-[#42524c] dark:text-[#a6b8b0]">
                {orderedQuestions.length} ranked questions
              </span>
              <div className="flex items-center gap-1.5">
                <CopyButton text={questionsPlainText} label="Copy questions" size="xs" />
                <button
                  type="button"
                  onClick={() => onTabChange('reply')}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#c8d6cf] bg-white px-2.5 py-1 text-xs font-semibold text-[#0d6e58] hover:bg-[#ecfdf5] dark:border-[#293832] dark:bg-[#18221e] dark:text-[#34d399]"
                >
                  Open Reply
                </button>
              </div>
            </div>

            {orderedQuestions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#c5d4cd] p-5 text-center text-[13px] text-[#566660] dark:border-[#23302b] dark:text-[#7f948b]">
                No open questions right now.
              </div>
            ) : (
              <ol className="space-y-2.5">
                {orderedQuestions.map((q) => {
                  const relatedPoint = q.relatedPointId
                    ? points.find((p) => p.id === q.relatedPointId)
                    : undefined;
                  return (
                    <li key={q.id} className="paper-card rounded-xl p-3.5 text-[13.5px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-num text-[11px] font-semibold text-[#566660] dark:text-[#7f948b]">
                          Q{q.rank}
                        </span>
                        <span
                          className={[
                            'rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                            PRIORITY_STYLES[q.priority] ?? PRIORITY_STYLES.Medium,
                          ].join(' ')}
                        >
                          {q.priority}
                        </span>
                      </div>

                      <p className="mt-1.5 leading-snug font-semibold text-[#111916] dark:text-[#eaf2ee]">
                        {q.question}
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#42524c] dark:text-[#a6b8b0]">
                        <span className="font-semibold">Why:</span> {q.whyItMatters}
                      </p>

                      {relatedPoint?.quote && (
                        <button
                          type="button"
                          onClick={() =>
                            onHighlightQuote(
                              relatedPoint.quote!,
                              relatedPoint.id,
                              relatedPoint.quoteSource ?? 'request'
                            )
                          }
                          className="mt-2 inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#0d6e58] hover:underline dark:text-[#34d399]"
                        >
                          <Quote className="h-3.5 w-3.5" aria-hidden="true" />
                          Highlight quote
                        </button>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        )}

        {/* Reply */}
        {activeTab === 'reply' && (
          <div id="rp-panel-reply" role="tabpanel" aria-labelledby="rp-tab-reply" className="animate-card-in">
            <ReplyPanel
              replyText={replyText}
              onReplyTextChange={onReplyTextChange}
              onProposeUpdates={onProposeUpdates}
              sampleReplyText={sampleReplyText}
              loading={replyLoading}
              error={replyError}
              proposal={replyProposal}
              currentPoints={points}
              manuallyEditedIds={manuallyEditedIds}
              canUndo={canUndo}
              undoMessage={undoMessage}
              onUndo={onUndo}
              onApplyApproved={onApplyApproved}
            />
          </div>
        )}
      </div>
    </section>
  );
}
