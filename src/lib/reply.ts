import type {
  BriefPoint,
  ClientQuestion,
  ConflictChoice,
  ProposedUpdate,
  ReplyAnalysisResult,
  RequiredCheckItem,
  RequiredCheckKey,
} from '../types/brief.js';
import { diagnoseQuoteMismatch, isExactQuoteInText } from './quotes.js';

export function verifyReplyUpdates(
  raw: ReplyAnalysisResult,
  replyText: string,
  currentPoints: BriefPoint[]
): ReplyAnalysisResult {
  const validIds = new Set(currentPoints.map((p) => p.id));

  const updates: ProposedUpdate[] = raw.updates.map((u) => {
    const trimmedQuote = u.replyQuote.trim();
    const quoteVerified = isExactQuoteInText(replyText, trimmedQuote);
    const hasValidTarget = u.action === 'update' && !!u.targetPointId && validIds.has(u.targetPointId);
    const action: 'update' | 'add' = hasValidTarget ? 'update' : 'add';
    const targetPointId = action === 'update' ? u.targetPointId : undefined;
    const nextStatus =
      !quoteVerified && u.newStatus === 'Confirmed' ? 'Unclear' : u.newStatus;
    const mismatchNote = !quoteVerified
      ? diagnoseQuoteMismatch(replyText, trimmedQuote, 'reply')
      : undefined;

    return {
      ...u,
      action,
      targetPointId,
      replyQuote: trimmedQuote,
      newStatus: nextStatus,
      quoteVerified,
      reason: mismatchNote && !u.reason.includes(mismatchNote) ? `${u.reason} (${mismatchNote})` : u.reason,
      contradictsOriginal: Boolean(u.contradictsOriginal),
    };
  });

  const priorityOrder: Record<string, number> = { High: 0, Medium: 1, Low: 2 };
  const newQuestions: ClientQuestion[] = [...(raw.newQuestions ?? [])]
    .sort((a, b) => {
      const pDiff = (priorityOrder[a.priority] ?? 3) - (priorityOrder[b.priority] ?? 3);
      if (pDiff !== 0) return pDiff;
      return a.rank - b.rank;
    })
    .map((q, index) => ({ ...q, rank: index + 1 }));

  return {
    summary: raw.summary,
    updates,
    newQuestions,
  };
}

export interface ApplyApprovedOptions {
  currentPoints: BriefPoint[];
  currentQuestions: ClientQuestion[];
  updates: ProposedUpdate[];
  approvedIds: ReadonlySet<string>;
  manuallyEditedIds: ReadonlySet<string>;
  allowOverwriteIds: ReadonlySet<string>;
  conflictChoices: Record<string, ConflictChoice>;
  newQuestions?: ClientQuestion[];
}

export interface ApplyApprovedResult {
  nextPoints: BriefPoint[];
  nextQuestions: ClientQuestion[];
  appliedCount: number;
  skippedManualCount: number;
  keptOriginalCount: number;
  /** Pairs of (approved update id -> point id that was changed or added). */
  appliedPairs: Array<{ updateId: string; pointId: string }>;
  /** Original point ids whose conflict was resolved by the user (keep original / use reply). */
  resolvedConflictPointIds: string[];
  previousPointsSnapshot: BriefPoint[];
  previousQuestionsSnapshot: ClientQuestion[];
}

export function applyApprovedUpdates(opts: ApplyApprovedOptions): ApplyApprovedResult {
  const previousPointsSnapshot = opts.currentPoints.map((p) => ({ ...p }));
  const previousQuestionsSnapshot = opts.currentQuestions.map((q) => ({ ...q }));

  const nextPoints: BriefPoint[] = opts.currentPoints.map((p) => ({ ...p }));
  let appliedCount = 0;
  let skippedManualCount = 0;
  let keptOriginalCount = 0;
  const appliedPairs: Array<{ updateId: string; pointId: string }> = [];
  const resolvedConflictPointIds: string[] = [];

  for (const update of opts.updates) {
    if (!opts.approvedIds.has(update.id)) continue;

    if (update.action === 'update' && update.targetPointId) {
      const idx = nextPoints.findIndex((p) => p.id === update.targetPointId);
      if (idx === -1) {
        const added: BriefPoint = {
          id: `reply-${update.id}`,
          category: update.category,
          text: update.newText,
          status: update.newStatus,
          quote: update.quoteVerified === false ? null : update.replyQuote,
          quoteSource: 'reply',
          quoteVerified: update.quoteVerified !== false,
          note:
            update.quoteVerified === false
              ? `${update.reason} (Reply quote could not be verified verbatim.)`
              : update.reason,
        };
        nextPoints.push(added);
        appliedPairs.push({ updateId: update.id, pointId: added.id });
        appliedCount += 1;
        continue;
      }

      const existing = nextPoints[idx];
      const isManuallyEdited = opts.manuallyEditedIds.has(existing.id);
      if (isManuallyEdited && !opts.allowOverwriteIds.has(update.id)) {
        skippedManualCount += 1;
        continue;
      }

      if (update.contradictsOriginal) {
        const choice: ConflictChoice = opts.conflictChoices[update.id] ?? 'mark_unclear';
        if (choice === 'keep_original') {
          keptOriginalCount += 1;
          resolvedConflictPointIds.push(existing.id);
          continue;
        }
        if (choice === 'mark_unclear') {
          nextPoints[idx] = {
            ...existing,
            status: 'Unclear',
            note: update.conflictSummary
              ? `Conflict between request and reply: ${update.conflictSummary}`
              : 'Conflict flagged between original request and client reply; kept as Unclear.',
          };
          appliedPairs.push({ updateId: update.id, pointId: existing.id });
          appliedCount += 1;
          continue;
        }
        resolvedConflictPointIds.push(existing.id);
      }

      const verified = update.quoteVerified !== false;
      nextPoints[idx] = {
        ...existing,
        category: update.category,
        text: update.newText,
        status: !verified && update.newStatus === 'Confirmed' ? 'Unclear' : update.newStatus,
        quote: verified ? update.replyQuote : null,
        quoteSource: 'reply',
        quoteVerified: verified,
        note: verified
          ? update.reason
          : `${update.reason} (Reply quote could not be verified verbatim; downgraded to Unclear.)`,
      };
      appliedPairs.push({ updateId: update.id, pointId: existing.id });
      appliedCount += 1;
      continue;
    }

    const verified = update.quoteVerified !== false;
    appliedPairs.push({ updateId: update.id, pointId: `reply-${update.id}` });
    nextPoints.push({
      id: `reply-${update.id}`,
      category: update.category,
      text: update.newText,
      status: !verified && update.newStatus === 'Confirmed' ? 'Unclear' : update.newStatus,
      quote: verified ? update.replyQuote : null,
      quoteSource: 'reply',
      quoteVerified: verified,
      note: verified
        ? update.reason
        : `${update.reason} (Reply quote could not be verified verbatim; downgraded to Unclear.)`,
    });
    appliedCount += 1;
  }

  // Drop questions that the approved reply has now answered:
  // 1) Direct match by relatedPointId becoming Confirmed, OR
  // 2) Topic match when the reply added/confirmed a singular scope area
  //    (pages, launch deadline, content handoff, budget, definition of done).
  const newlyConfirmedPoints = appliedPairs
    .map((pair) => nextPoints.find((p) => p.id === pair.pointId))
    .filter((p): p is BriefPoint => !!p && p.status === 'Confirmed');

  const answeredPointIds = new Set(newlyConfirmedPoints.map((p) => p.id));

  const confirmedTopics = new Set<string>();
  for (const p of newlyConfirmedPoints) {
    const combined = `${p.text} ${p.quote ?? ''}`;
    if (p.category === 'deliverables' && /\b(page|pages|section|sections|screen|screens|home|gallery|about|contact|pricing)\b/i.test(combined)) {
      confirmedTopics.add('pages');
    }
    if (p.category === 'dates' && /\b(launch|deadline|delivery|target|by\s+[a-z]+|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d{1,2})\b/i.test(combined)) {
      confirmedTopics.add('deadline');
    }
    if (p.category === 'responsibilities' || /\b(photos|copy|content|assets|google drive|whatsapp)\b/i.test(combined)) {
      if (p.category === 'responsibilities' || /\b(send|deliver|share|provide)\b/i.test(combined)) {
        confirmedTopics.add('content_provider');
      }
    }
    if (requiredCheckKeyForPoint(p) === 'definition_of_done') {
      confirmedTopics.add('definition_of_done');
    }
    if (/\b(budget|price|cost|₹|\$|€|£|inr|usd)\b/i.test(combined)) {
      confirmedTopics.add('budget');
    }
  }

  const isAnsweredByConfirmedTopic = (q: ClientQuestion): boolean => {
    const qText = `${q.question} ${q.whyItMatters}`;
    if (confirmedTopics.has('pages') && /\b(specific pages|how many pages|which pages|page count|pages should be included)\b/i.test(qText)) {
      return true;
    }
    if (confirmedTopics.has('deadline') && /\b(launch date|target date|deadline|instead of asap|exact date.*launch|timeline)\b/i.test(qText)) {
      return true;
    }
    if (confirmedTopics.has('content_provider') && /\b(photos|copy|content|assets|text).*(sent|provide|deliver|who|date)\b/i.test(qText)) {
      return true;
    }
    if (confirmedTopics.has('definition_of_done') && /\b(sign[- ]?off|definition of done|criteria.*approve|counts as done)\b/i.test(qText)) {
      return true;
    }
    if (confirmedTopics.has('budget') && /\b(budget|price range|cost)\b/i.test(qText)) {
      return true;
    }
    return false;
  };

  const nextQuestions = previousQuestionsSnapshot
    .filter((q) => {
      if (q.relatedPointId && answeredPointIds.has(q.relatedPointId)) return false;
      if (isAnsweredByConfirmedTopic(q)) return false;
      return true;
    })
    .map((q, idx) => ({ ...q, rank: idx + 1 }));

  if (appliedCount > 0 && opts.newQuestions?.length) {
    const existingTexts = new Set(nextQuestions.map((q) => q.question.trim().toLowerCase()));
    const pairByUpdateId = new Map(appliedPairs.map((pair) => [pair.updateId, pair.pointId]));
    const knownPointIds = new Set(nextPoints.map((p) => p.id));
    for (const q of opts.newQuestions) {
      const normalized = q.question.trim().toLowerCase();
      if (existingTexts.has(normalized)) continue;
      const related = q.relatedPointId
        ? (pairByUpdateId.get(q.relatedPointId) ??
          (knownPointIds.has(q.relatedPointId) ? q.relatedPointId : undefined))
        : undefined;
      nextQuestions.push({
        ...q,
        id: `reply-q-${nextQuestions.length + 1}-${q.id}`,
        rank: nextQuestions.length + 1,
        relatedPointId: related,
      });
      existingTexts.add(normalized);
    }
  }

  return {
    nextPoints,
    nextQuestions,
    appliedCount,
    skippedManualCount,
    keptOriginalCount,
    appliedPairs,
    resolvedConflictPointIds,
    previousPointsSnapshot,
    previousQuestionsSnapshot,
  };
}

const STATUS_RANK: Record<string, number> = { Missing: 0, Unclear: 1, Confirmed: 2 };

export function requiredCheckKeyForPoint(point: BriefPoint): RequiredCheckKey | null {
  switch (point.category) {
    case 'deliverables':
      return 'pages';
    case 'features':
      return 'features';
    case 'responsibilities':
      return 'content_provider';
    case 'dates':
      return 'deadline';
    case 'constraints':
      return /definition of done|\bqa\b|tested|browser|acceptance|sign[- ]?off|criteria/i.test(
        `${point.text} ${point.quote ?? ''}`
      )
        ? 'definition_of_done'
        : null;
    default:
      return null;
  }
}

/**
 * After approved reply updates are applied, upgrade the 5-area completeness check where the
 * reply genuinely answered an area (Missing -> Unclear/Confirmed, Unclear -> Confirmed).
 * Never downgrades an area, and tags upgraded areas with `updatedByReply`.
 */
export function refreshRequiredChecks(
  checks: RequiredCheckItem[],
  appliedPairs: Array<{ updateId: string; pointId: string }>,
  points: BriefPoint[]
): RequiredCheckItem[] {
  const next = checks.map((c) => ({ ...c }));
  for (const pair of appliedPairs) {
    const point = points.find((p) => p.id === pair.pointId);
    if (!point || point.quoteSource !== 'reply') continue;
    const key = requiredCheckKeyForPoint(point);
    if (!key) continue;
    const idx = next.findIndex((c) => c.key === key);
    if (idx === -1) continue;
    const current = next[idx];
    if ((STATUS_RANK[point.status] ?? 0) <= (STATUS_RANK[current.status] ?? 0)) continue;
    next[idx] = {
      ...current,
      status: point.status,
      evidenceQuote: point.quote,
      detail: point.text,
      updatedByReply: true,
    };
  }
  return next;
}
