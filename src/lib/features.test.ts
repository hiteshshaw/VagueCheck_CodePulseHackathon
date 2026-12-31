import { describe, expect, it } from 'vitest';
import { computeReadiness, formatClientMessage } from './briefBuilder.js';
import { diagnoseQuoteMismatch } from './quotes.js';
import { applyApprovedUpdates, refreshRequiredChecks } from './reply.js';
import type {
  BriefPoint,
  ClientQuestion,
  ProposedUpdate,
  RequiredCheckItem,
} from '../types/brief.js';

const checks = (statuses: Array<'Confirmed' | 'Unclear' | 'Missing'>): RequiredCheckItem[] => {
  const keys = ['pages', 'features', 'content_provider', 'deadline', 'definition_of_done'] as const;
  return keys.map((key, i) => ({
    key,
    label: key,
    status: statuses[i],
    evidenceQuote: null,
    detail: 'detail',
  }));
};

const pt = (over: Partial<BriefPoint> & Pick<BriefPoint, 'id' | 'status'>): BriefPoint => ({
  category: 'dates',
  text: 'point',
  quote: 'q',
  ...over,
});

describe('quote readiness badge', () => {
  it('is blocked when contradictions are unresolved or nothing is confirmed', () => {
    const conflict = computeReadiness({
      points: [pt({ id: 'a', status: 'Confirmed' })],
      requiredChecks: checks(['Confirmed', 'Confirmed', 'Confirmed', 'Confirmed', 'Confirmed']),
      openConflictCount: 2,
    });
    expect(conflict.level).toBe('blocked');
    expect(conflict.detail).toContain('2 unresolved contradictions');

    const none = computeReadiness({
      points: [pt({ id: 'a', status: 'Unclear' })],
      requiredChecks: checks(['Unclear', 'Missing', 'Missing', 'Missing', 'Missing']),
      openConflictCount: 0,
    });
    expect(none.level).toBe('blocked');
  });

  it('is needs-clarification until all 5 checks are confirmed, then ready', () => {
    const partial = computeReadiness({
      points: [pt({ id: 'a', status: 'Confirmed' }), pt({ id: 'b', status: 'Unclear' })],
      requiredChecks: checks(['Confirmed', 'Confirmed', 'Unclear', 'Missing', 'Missing']),
      openConflictCount: 0,
    });
    expect(partial.level).toBe('needs');
    expect(partial.detail).toContain('2/5 checks confirmed');

    const ready = computeReadiness({
      points: [pt({ id: 'a', status: 'Confirmed' })],
      requiredChecks: checks(['Confirmed', 'Confirmed', 'Confirmed', 'Confirmed', 'Confirmed']),
      openConflictCount: 0,
    });
    expect(ready.level).toBe('ready');
  });
});

describe('client follow-up message', () => {
  const questions: ClientQuestion[] = [
    { id: 'q2', priority: 'Low', rank: 2, question: 'Low question?', whyItMatters: 'Low why.' },
    { id: 'q1', priority: 'High', rank: 1, question: 'High question?', whyItMatters: 'High why.' },
  ];

  it('builds a short chat message and a formal email from ranked questions only', () => {
    const chat = formatClientMessage({ title: 'Bakery Site', questions, tone: 'chat' });
    expect(chat.indexOf('1. High question?')).toBeGreaterThan(-1);
    expect(chat.indexOf('2. Low question?')).toBeGreaterThan(chat.indexOf('1. High question?'));
    expect(chat).not.toContain('Subject:');

    const email = formatClientMessage({ title: 'Bakery Site', questions, tone: 'email' });
    expect(email).toContain('Subject: Quick questions before I quote');
    expect(email).toContain("Why I'm asking: High why.");
    expect(email).toContain('[Your name]');
  });

  it('does not invent questions when none remain', () => {
    const msg = formatClientMessage({ title: 'X', questions: [], tone: 'chat' });
    expect(msg).toContain('I have everything I need');
  });
});

describe('reply loop closes the completeness check', () => {
  const basePoints: BriefPoint[] = [
    pt({ id: 'm1', category: 'dates', status: 'Missing', quote: null, text: 'Deadline missing' }),
    pt({ id: 'u1', category: 'features', status: 'Unclear', quote: 'maybe a form', text: 'Maybe form' }),
  ];
  const questions: ClientQuestion[] = [
    { id: 'q1', priority: 'High', rank: 1, question: 'Deadline?', whyItMatters: 'w', relatedPointId: 'm1' },
    { id: 'q2', priority: 'Low', rank: 2, question: 'Form?', whyItMatters: 'w', relatedPointId: 'u1' },
  ];
  const update: ProposedUpdate = {
    id: 'x1',
    action: 'update',
    targetPointId: 'm1',
    category: 'dates',
    newText: 'Launch on June 20.',
    newStatus: 'Confirmed',
    replyQuote: 'June 20',
    reason: 'Date given.',
    contradictsOriginal: false,
    quoteVerified: true,
  };

  it('upgrades the matching area, tags it, drops the answered question, never downgrades', () => {
    const outcome = applyApprovedUpdates({
      currentPoints: basePoints,
      currentQuestions: questions,
      updates: [update],
      approvedIds: new Set(['x1']),
      manuallyEditedIds: new Set(),
      allowOverwriteIds: new Set(),
      conflictChoices: {},
    });

    expect(outcome.nextQuestions.map((q) => q.id)).toEqual(['q2']);
    expect(outcome.nextQuestions[0].rank).toBe(1);

    const refreshed = refreshRequiredChecks(
      checks(['Confirmed', 'Unclear', 'Missing', 'Missing', 'Missing']),
      outcome.appliedPairs,
      outcome.nextPoints
    );
    const deadline = refreshed.find((c) => c.key === 'deadline')!;
    expect(deadline.status).toBe('Confirmed');
    expect(deadline.updatedByReply).toBe(true);
    expect(deadline.evidenceQuote).toBe('June 20');
    expect(refreshed.find((c) => c.key === 'pages')!.status).toBe('Confirmed');
    expect(refreshed.find((c) => c.key === 'pages')!.updatedByReply).toBeUndefined();
  });

  it('keep_original resolves the conflict without counting as an applied change', () => {
    const outcome = applyApprovedUpdates({
      currentPoints: basePoints,
      currentQuestions: questions,
      updates: [{ ...update, contradictsOriginal: true }],
      approvedIds: new Set(['x1']),
      manuallyEditedIds: new Set(),
      allowOverwriteIds: new Set(),
      conflictChoices: { x1: 'keep_original' },
    });

    expect(outcome.appliedCount).toBe(0);
    expect(outcome.keptOriginalCount).toBe(1);
    expect(outcome.resolvedConflictPointIds).toEqual(['m1']);
    expect(outcome.nextPoints[0].status).toBe('Missing');
  });
});

describe('quote mismatch diagnostics', () => {
  it('distinguishes smart punctuation, whitespace, capitalization, and paraphrase', () => {
    expect(
      diagnoseQuoteMismatch("We'll launch on May 10.", 'We’ll launch on May 10.', 'request')
    ).toContain('punctuation/smart quotes');

    expect(
      diagnoseQuoteMismatch('Launch on\nMay 10.', 'Launch on May 10.', 'request')
    ).toContain('line breaks or spacing');

    expect(
      diagnoseQuoteMismatch('Launch on May 10.', 'launch on may 10.', 'reply')
    ).toContain('capitalization');

    expect(
      diagnoseQuoteMismatch('Launch on May 10.', 'Budget is $5,000', 'request')
    ).toContain('paraphrased or absent');
  });
});
