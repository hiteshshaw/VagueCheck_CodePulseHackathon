import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  MessageSquarePlus,
  Quote,
  RefreshCw,
  Undo2,
  X,
} from 'lucide-react';
import type {
  BriefPoint,
  ConflictChoice,
  ProposedUpdate,
  ReplyAnalysisResult,
} from '../types/brief.js';
import { CATEGORY_META, MAX_REQUEST_LENGTH } from '../lib/constants.js';
import { MagneticButton } from './motion/MagneticButton.js';
import { StatusBadge } from './StatusBadge.js';

interface ReplyPanelProps {
  replyText: string;
  onReplyTextChange: (next: string) => void;
  onProposeUpdates: () => void;
  sampleReplyText?: string | null;
  loading: boolean;
  error: { message: string; status?: number } | null;
  proposal: ReplyAnalysisResult | null;
  currentPoints: BriefPoint[];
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

export function ReplyPanel({
  replyText,
  onReplyTextChange,
  onProposeUpdates,
  sampleReplyText,
  loading,
  error,
  proposal,
  currentPoints,
  manuallyEditedIds,
  canUndo,
  undoMessage,
  onUndo,
  onApplyApproved,
}: ReplyPanelProps) {
  const [decisions, setDecisions] = useState<Record<string, 'approve' | 'skip'>>({});
  const [allowOverwriteIds, setAllowOverwriteIds] = useState<Set<string>>(new Set());
  const [conflictChoices, setConflictChoices] = useState<Record<string, ConflictChoice>>({});
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!proposal) {
      setDecisions({});
      setAllowOverwriteIds(new Set());
      setConflictChoices({});
      return;
    }
    const nextDecisions: Record<string, 'approve' | 'skip'> = {};
    const nextConflicts: Record<string, ConflictChoice> = {};
    for (const u of proposal.updates) {
      nextDecisions[u.id] = 'approve';
      if (u.contradictsOriginal) nextConflicts[u.id] = 'mark_unclear';
    }
    setDecisions(nextDecisions);
    setAllowOverwriteIds(new Set());
    setConflictChoices(nextConflicts);
  }, [proposal]);

  const approvedIds = new Set(
    (proposal?.updates ?? []).filter((u) => decisions[u.id] === 'approve').map((u) => u.id)
  );

  const toggleDecision = (id: string, value: 'approve' | 'skip') => {
    setDecisions((prev) => ({ ...prev, [id]: value }));
  };

  const toggleAllowOverwrite = (id: string) => {
    setAllowOverwriteIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!replyText.trim()) {
      setValidationError('Paste the client’s follow-up reply first.');
      return;
    }
    if (replyText.length > MAX_REQUEST_LENGTH) {
      setValidationError(
        `Reply must be ${MAX_REQUEST_LENGTH.toLocaleString()} characters or fewer.`
      );
      return;
    }
    setValidationError(null);
    onProposeUpdates();
  };

  const isBusy503 = error?.status === 503;

  const findExisting = (update: ProposedUpdate): BriefPoint | undefined =>
    update.action === 'update' && update.targetPointId
      ? currentPoints.find((p) => p.id === update.targetPointId)
      : undefined;

  const blockedApprovedCount = (proposal?.updates ?? []).filter((u) => {
    if (!approvedIds.has(u.id)) return false;
    const existing = findExisting(u);
    return !!existing && manuallyEditedIds.has(existing.id) && !allowOverwriteIds.has(u.id);
  }).length;
  const readyToApplyCount = approvedIds.size - blockedApprovedCount;

  return (
    <div className="@container space-y-4">
      {canUndo && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#a7f3d0] bg-[#ecfdf5] px-3 py-2.5 text-xs text-[#0d6e58] dark:border-[#1b4738] dark:bg-[#0d231c] dark:text-[#34d399]">
          <span className="font-medium">
            {undoMessage || 'Approved reply updates were applied.'}
          </span>
          <button
            type="button"
            onClick={onUndo}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#a7f3d0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0d6e58] transition-colors hover:bg-[#d1fae5] dark:border-[#1b4738] dark:bg-[#0d1411] dark:text-[#34d399]"
          >
            <Undo2 className="h-3 w-3" aria-hidden="true" />
            Undo
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="client-reply-input"
            className="text-xs font-semibold text-[#111916] dark:text-[#eaf2ee]"
          >
            Paste client’s follow-up reply
          </label>
          <div className="flex items-center gap-2">
            {sampleReplyText && !replyText.trim() && (
              <button
                type="button"
                onClick={() => {
                  onReplyTextChange(sampleReplyText);
                  setValidationError(null);
                }}
                className="cursor-pointer rounded-md border border-[#0d6e58]/30 bg-[#ecfdf5] px-2 py-0.5 text-[10px] font-semibold text-[#0d6e58] transition-colors hover:bg-[#d1fae5] dark:border-[#34d399]/35 dark:bg-[#0f241d] dark:text-[#34d399]"
              >
                Insert sample reply
              </button>
            )}
            <span className="font-mono-num text-[10px] text-[#566660] dark:text-[#7f948b]">
              {replyText.length.toLocaleString()} / {MAX_REQUEST_LENGTH.toLocaleString()}
            </span>
          </div>
        </div>

        <textarea
          id="client-reply-input"
          value={replyText}
          onChange={(e) => {
            onReplyTextChange(e.target.value);
            if (validationError) setValidationError(null);
          }}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !loading) {
              e.preventDefault();
              handleSubmit(e);
            }
          }}
          rows={4}
          placeholder="Paste the client’s answers to your follow-up questions. Nothing updates automatically until you approve it."
          className="w-full resize-y rounded-xl border border-[#d4e0da] bg-[#f5f7f5] p-3 text-xs leading-relaxed text-[#111916] placeholder-[#566660]/75 outline-none focus:border-[#0d6e58] focus:bg-white dark:border-[#23302b] dark:bg-[#0d1411] dark:text-[#eaf2ee] dark:placeholder-[#7f948b]/75 dark:focus:border-[#34d399] dark:focus:bg-[#0a100e]"
        />

        {validationError && (
          <p
            role="alert"
            className="flex items-center gap-1.5 rounded-lg border border-[#f0bfc3] bg-[#fdf0f1] px-2.5 py-2 text-[11px] font-medium text-[#a8242f] dark:border-[#63252c] dark:bg-[#2c1316] dark:text-[#fca5a5]"
          >
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{validationError}</span>
          </p>
        )}

        {error && (
          <div
            role="alert"
            className={[
              'rounded-xl border p-3 text-xs',
              isBusy503
                ? 'border-[#eed384] bg-[#fef7e0] text-[#8a5a00] dark:border-[#5c4716] dark:bg-[#29200c] dark:text-[#fcd34d]'
                : 'border-[#f0bfc3] bg-[#fdf0f1] text-[#a8242f] dark:border-[#63252c] dark:bg-[#2c1316] dark:text-[#fca5a5]',
            ].join(' ')}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold">
                  {isBusy503 ? 'Model is busy.' : 'Could not analyze reply.'}
                </p>
                <p className="mt-0.5 text-[11px] opacity-90">{error.message}</p>
              </div>
              <button
                type="button"
                onClick={onProposeUpdates}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-current/25 bg-white/80 px-2.5 py-1 text-[11px] font-semibold dark:bg-black/25"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                Retry
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5">
          <span className="font-mono-num hidden text-[10px] text-[#566660] sm:inline dark:text-[#7f948b]">
            Ctrl/⌘ + Enter
          </span>
          <MagneticButton
            type="submit"
            size="sm"
            loading={loading}
            loadingStages={['Comparing reply…', 'Checking quotes…']}
          >
            <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Propose updates</span>
          </MagneticButton>
        </div>
      </form>

      {proposal && (
        <div className="space-y-3 border-t border-[#d4e0da] pt-3 dark:border-[#23302b]">
          <p className="text-xs leading-relaxed text-[#42524c] dark:text-[#a6b8b0]">
            {proposal.summary}
          </p>

          {proposal.updates.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#c5d4cd] p-4 text-center text-xs text-[#566660] dark:border-[#23302b] dark:text-[#7f948b]">
              No point changes proposed from this reply.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#bdebd5] bg-[#ecfdf5]/75 px-3 py-2 dark:border-[#1b4738] dark:bg-[#0d231c]/80">
                <span className="font-mono-num text-[11px] font-semibold text-[#0d6e58] dark:text-[#34d399]">
                  {readyToApplyCount} of {proposal.updates.length} selected to apply
                </span>
                <MagneticButton
                  type="button"
                  size="sm"
                  disabled={readyToApplyCount === 0}
                  onClick={() =>
                    onApplyApproved({
                      approvedIds,
                      allowOverwriteIds,
                      conflictChoices,
                    })
                  }
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Apply approved ({readyToApplyCount})</span>
                </MagneticButton>
              </div>

              <div className="space-y-3">
                {proposal.updates.map((update) => {
                  const existing = findExisting(update);
                  const isApproved = decisions[update.id] === 'approve';
                  const isManuallyEdited = !!existing && manuallyEditedIds.has(existing.id);
                  const overwriteAllowed = allowOverwriteIds.has(update.id);
                  const blockedByManualEdit = isApproved && isManuallyEdited && !overwriteAllowed;
                  const choice: ConflictChoice = conflictChoices[update.id] ?? 'mark_unclear';

                  return (
                    <div
                      key={update.id}
                      className={[
                        'paper-card rounded-xl p-3 space-y-2.5 transition-opacity',
                        !isApproved ? 'opacity-55' : '',
                      ].join(' ')}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono-num rounded bg-[#f5f7f5] px-1.5 py-0.5 text-[10px] font-semibold text-[#42524c] uppercase dark:bg-[#0d1411] dark:text-[#a6b8b0]">
                            {update.action === 'update' ? 'Update' : 'Add'} ·{' '}
                            {CATEGORY_META[update.category].shortLabel}
                          </span>
                          <span className="font-mono-num rounded border border-[#eed384] bg-[#fef7e0] px-1.5 py-0.5 text-[10px] font-semibold text-[#8a5a00] dark:border-[#5c4716] dark:bg-[#29200c] dark:text-[#fcd34d]">
                            From reply
                          </span>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => toggleDecision(update.id, 'approve')}
                            aria-pressed={isApproved}
                            className={[
                              'inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors',
                              isApproved
                                ? 'border-[#0d6e58] bg-[#0d6e58] text-white dark:border-[#34d399] dark:bg-[#34d399] dark:text-[#071510]'
                                : 'border-[#c8d6cf] bg-white text-[#42524c] hover:border-[#0d6e58]/50 dark:border-[#23302b] dark:bg-[#0d1411] dark:text-[#a6b8b0]',
                            ].join(' ')}
                          >
                            <Check className="h-3 w-3" aria-hidden="true" />
                            {isApproved ? 'Approved' : 'Approve'}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleDecision(update.id, 'skip')}
                            aria-pressed={!isApproved}
                            className={[
                              'inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors',
                              !isApproved
                                ? 'border-[#566660] bg-[#566660] text-white dark:border-[#7f948b] dark:bg-[#2e4038]'
                                : 'border-[#c8d6cf] bg-white text-[#42524c] hover:border-[#566660] dark:border-[#23302b] dark:bg-[#0d1411] dark:text-[#a6b8b0]',
                            ].join(' ')}
                          >
                            <X className="h-3 w-3" aria-hidden="true" />
                            {!isApproved ? 'Skipped' : 'Skip'}
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-2 @md:grid-cols-2">
                        {existing && (
                          <div className="rounded-lg border border-[#d4e0da] bg-[#f5f7f5] p-2.5 text-[11px] dark:border-[#23302b] dark:bg-[#0d1411]">
                            <div className="mb-1 flex items-center justify-between gap-1">
                              <span className="font-mono-num text-[10px] font-semibold text-[#566660] uppercase dark:text-[#7f948b]">
                                Current (old)
                              </span>
                              <StatusBadge status={existing.status} size="xs" />
                            </div>
                            <p className="leading-snug text-[#42524c] dark:text-[#a6b8b0]">
                              {existing.text}
                            </p>
                          </div>
                        )}

                        <div
                          className={[
                            'rounded-lg border p-2.5 text-[11px]',
                            update.contradictsOriginal && choice !== 'use_reply'
                              ? 'border-[#eed384] bg-[#fef7e0] dark:border-[#5c4716] dark:bg-[#29200c]'
                              : 'border-[#a7f3d0] bg-[#ecfdf5] dark:border-[#1b4738] dark:bg-[#0d231c]',
                            !existing ? '@md:col-span-2' : '',
                          ].join(' ')}
                        >
                          <div className="mb-1 flex items-center justify-between gap-1">
                            <span
                              className={[
                                'font-mono-num text-[10px] font-semibold uppercase',
                                update.contradictsOriginal && choice !== 'use_reply'
                                  ? 'text-[#8a5a00] dark:text-[#fcd34d]'
                                  : 'text-[#0d6e58] dark:text-[#34d399]',
                              ].join(' ')}
                            >
                              Proposed (new)
                            </span>
                            <StatusBadge status={update.newStatus} size="xs" />
                          </div>
                          <p className="leading-snug font-medium text-[#111916] dark:text-[#eaf2ee]">
                            {update.newText}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-1.5 rounded-lg border border-[#d4e0da] bg-[#f5f7f5] px-2.5 py-1.5 text-[11px] text-[#42524c] dark:border-[#23302b] dark:bg-[#0d1411] dark:text-[#a6b8b0]">
                        <Quote className="mt-0.5 h-3 w-3 shrink-0 text-[#0d6e58] dark:text-[#34d399]" aria-hidden="true" />
                        <span>“{update.replyQuote}”</span>
                      </div>

                      {update.quoteVerified === false && (
                        <p className="flex items-center gap-1.5 rounded-lg border border-[#eed384] bg-[#fef7e0] px-2.5 py-1.5 text-[11px] font-medium text-[#8a5a00] dark:border-[#5c4716] dark:bg-[#29200c] dark:text-[#fcd34d]">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            Quote could not be verified verbatim in the reply; downgraded to Unclear.
                          </span>
                        </p>
                      )}

                      {isManuallyEdited && (
                        <div className="rounded-lg border border-[#eed384] bg-[#fef7e0] p-2.5 text-[11px] text-[#8a5a00] dark:border-[#5c4716] dark:bg-[#29200c] dark:text-[#fcd34d]">
                          <p className="font-semibold">You manually edited this point</p>
                          <label className="mt-1.5 flex cursor-pointer items-center gap-2">
                            <input
                              type="checkbox"
                              checked={overwriteAllowed}
                              onChange={() => toggleAllowOverwrite(update.id)}
                              className="h-3.5 w-3.5 rounded accent-[#0d6e58]"
                            />
                            <span>Allow overwriting my manual edit</span>
                          </label>
                          {blockedByManualEdit && (
                            <p className="mt-1 opacity-90">
                              This update will be skipped unless you check the box above.
                            </p>
                          )}
                        </div>
                      )}

                      {update.contradictsOriginal && (
                        <div className="space-y-2 rounded-lg border border-[#f0bfc3] bg-[#fdf0f1] p-2.5 text-[11px] text-[#a8242f] dark:border-[#63252c] dark:bg-[#2c1316] dark:text-[#fca5a5]">
                          <div className="flex items-start gap-1.5">
                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <div>
                              <p className="font-semibold">Conflict with original request</p>
                              {update.conflictSummary && (
                                <p className="mt-0.5 opacity-90">{update.conflictSummary}</p>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {(
                              [
                                ['keep_original', 'Keep original'],
                                ['use_reply', 'Use client reply'],
                                ['mark_unclear', 'Mark Unclear'],
                              ] as Array<[ConflictChoice, string]>
                            ).map(([value, label]) => (
                              <button
                                key={value}
                                type="button"
                                onClick={() =>
                                  setConflictChoices((prev) => ({ ...prev, [update.id]: value }))
                                }
                                className={[
                                  'cursor-pointer rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors',
                                  choice === value
                                    ? 'border-[#a8242f] bg-[#a8242f] text-white dark:border-[#fca5a5] dark:bg-[#fca5a5] dark:text-[#2c1316]'
                                    : 'border-[#f0bfc3] bg-white text-[#a8242f] dark:border-[#63252c] dark:bg-[#1e0c0e] dark:text-[#fca5a5]',
                                ].join(' ')}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <p className="text-[11px] text-[#566660] dark:text-[#7f948b]">
                        Reason: {update.reason}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="text-[11px] text-[#8a5a00] dark:text-[#fcd34d]">
                  {blockedApprovedCount > 0 && (
                    <span>{blockedApprovedCount} blocked by manual-edit guard</span>
                  )}
                </div>
                <MagneticButton
                  type="button"
                  size="sm"
                  disabled={readyToApplyCount === 0}
                  onClick={() =>
                    onApplyApproved({
                      approvedIds,
                      allowOverwriteIds,
                      conflictChoices,
                    })
                  }
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Apply approved ({readyToApplyCount})</span>
                </MagneticButton>
              </div>
            </>
          )}

          {proposal.newQuestions.length > 0 && (
            <div className="rounded-xl border border-[#d4e0da] bg-[#f5f7f5] p-3 dark:border-[#23302b] dark:bg-[#0d1411]">
              <p className="text-[11px] font-bold text-[#111916] dark:text-[#eaf2ee]">
                New follow-up questions ({proposal.newQuestions.length})
              </p>
              <ul className="mt-2 space-y-1.5 text-[11px] text-[#42524c] dark:text-[#a6b8b0]">
                {proposal.newQuestions.map((q) => (
                  <li key={q.id} className="leading-snug">
                    <span className="font-mono-num mr-1.5 font-semibold text-[#0d6e58] dark:text-[#34d399]">
                      [{q.priority}]
                    </span>
                    {q.question}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
