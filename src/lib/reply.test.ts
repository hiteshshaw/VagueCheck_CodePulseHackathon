import { describe, expect, it } from 'vitest';
import { applyApprovedUpdates, verifyReplyUpdates } from './reply.js';
import type { BriefPoint, ReplyAnalysisResult } from '../types/brief.js';

const basePoints: BriefPoint[] = [
  {
    id: 'p1',
    category: 'dates',
    text: 'Launch ASAP (no exact date).',
    status: 'Unclear',
    quote: 'launch ASAP',
    quoteSource: 'request',
    quoteVerified: true,
  },
  {
    id: 'p2',
    category: 'constraints',
    text: 'Static build with no backend.',
    status: 'Confirmed',
    quote: 'static build with no backend',
    quoteSource: 'request',
    quoteVerified: true,
  },
];

describe('reply update verification and approval gating', () => {
  it('verifies reply quotes verbatim and downgrades unverified Confirmed updates to Unclear', () => {
    const replyText = 'Let us launch on April 15.';
    const raw: ReplyAnalysisResult = {
      summary: 'Client gave a date.',
      updates: [
        {
          id: 'u1',
          action: 'update',
          targetPointId: 'p1',
          category: 'dates',
          newText: 'Launch on April 15.',
          newStatus: 'Confirmed',
          replyQuote: 'launch on April 15',
          reason: 'Explicit date provided.',
          contradictsOriginal: false,
        },
        {
          id: 'u2',
          action: 'add',
          category: 'constraints',
          newText: 'Budget is $10,000.',
          newStatus: 'Confirmed',
          replyQuote: 'budget is $10,000',
          reason: 'Fabricated quote test.',
          contradictsOriginal: false,
        },
      ],
      newQuestions: [],
    };

    const verified = verifyReplyUpdates(raw, replyText, basePoints);
    expect(verified.updates[0].quoteVerified).toBe(true);
    expect(verified.updates[0].newStatus).toBe('Confirmed');
    expect(verified.updates[1].quoteVerified).toBe(false);
    expect(verified.updates[1].newStatus).toBe('Unclear');
  });

  it('converts invalid targetPointId to action: add', () => {
    const replyText = 'Please also add a FAQ page.';
    const raw: ReplyAnalysisResult = {
      summary: 'Added FAQ.',
      updates: [
        {
          id: 'u1',
          action: 'update',
          targetPointId: 'nonexistent-id',
          category: 'deliverables',
          newText: 'FAQ page.',
          newStatus: 'Confirmed',
          replyQuote: 'add a FAQ page',
          reason: 'New deliverable.',
          contradictsOriginal: false,
        },
      ],
      newQuestions: [],
    };

    const verified = verifyReplyUpdates(raw, replyText, basePoints);
    expect(verified.updates[0].action).toBe('add');
    expect(verified.updates[0].targetPointId).toBeUndefined();
  });

  it('applies approved updates only, stamps quoteSource reply, and keeps immutable undo snapshot', () => {
    const proposal = verifyReplyUpdates(
      {
        summary: 'Date clarified.',
        updates: [
          {
            id: 'u1',
            action: 'update',
            targetPointId: 'p1',
            category: 'dates',
            newText: 'Launch on April 15.',
            newStatus: 'Confirmed',
            replyQuote: 'April 15',
            reason: 'Confirmed.',
            contradictsOriginal: false,
          },
          {
            id: 'u2',
            action: 'add',
            category: 'deliverables',
            newText: 'Skip me.',
            newStatus: 'Confirmed',
            replyQuote: 'April 15',
            reason: 'Unapproved test.',
            contradictsOriginal: false,
          },
        ],
        newQuestions: [
          {
            id: 'nq1',
            priority: 'Medium',
            rank: 1,
            question: 'Who approves staging?',
            whyItMatters: 'Prevents launch stall.',
          },
        ],
      },
      'We can launch on April 15.',
      basePoints
    );

    const outcome = applyApprovedUpdates({
      currentPoints: basePoints,
      currentQuestions: [],
      updates: proposal.updates,
      approvedIds: new Set(['u1']),
      manuallyEditedIds: new Set(),
      allowOverwriteIds: new Set(),
      conflictChoices: {},
      newQuestions: proposal.newQuestions,
    });

    expect(outcome.appliedCount).toBe(1);
    expect(outcome.nextPoints).toHaveLength(2);
    expect(outcome.nextPoints[0].text).toBe('Launch on April 15.');
    expect(outcome.nextPoints[0].quoteSource).toBe('reply');
    expect(outcome.previousPointsSnapshot[0].text).toBe('Launch ASAP (no exact date).');
    expect(outcome.nextQuestions).toHaveLength(1);
  });

  it('enforces manual-edit overwrite guard and 3-way conflict choices', () => {
    const proposal = verifyReplyUpdates(
      {
        summary: 'Reply conflicts with static constraint.',
        updates: [
          {
            id: 'u-manual',
            action: 'update',
            targetPointId: 'p1',
            category: 'dates',
            newText: 'Overwrite attempt.',
            newStatus: 'Confirmed',
            replyQuote: 'May 1',
            reason: 'Updated date.',
            contradictsOriginal: false,
          },
          {
            id: 'u-conflict',
            action: 'update',
            targetPointId: 'p2',
            category: 'constraints',
            newText: 'Add Stripe backend.',
            newStatus: 'Confirmed',
            replyQuote: 'Stripe backend',
            reason: 'Contradiction.',
            contradictsOriginal: true,
            conflictSummary: 'Static vs backend.',
          },
        ],
        newQuestions: [],
      },
      'Actually May 1 and please add a Stripe backend.',
      basePoints
    );

    // Manual edit blocked without allowOverwriteIds; conflict defaults to mark_unclear
    const first = applyApprovedUpdates({
      currentPoints: basePoints,
      currentQuestions: [],
      updates: proposal.updates,
      approvedIds: new Set(['u-manual', 'u-conflict']),
      manuallyEditedIds: new Set(['p1']),
      allowOverwriteIds: new Set(),
      conflictChoices: { 'u-conflict': 'mark_unclear' },
    });

    expect(first.skippedManualCount).toBe(1);
    expect(first.nextPoints[0].text).toBe('Launch ASAP (no exact date).');
    expect(first.nextPoints[1].status).toBe('Unclear');

    // keep_original leaves p2 untouched
    const keep = applyApprovedUpdates({
      currentPoints: basePoints,
      currentQuestions: [],
      updates: proposal.updates,
      approvedIds: new Set(['u-conflict']),
      manuallyEditedIds: new Set(),
      allowOverwriteIds: new Set(),
      conflictChoices: { 'u-conflict': 'keep_original' },
    });
    expect(keep.nextPoints[1].text).toBe('Static build with no backend.');
    expect(keep.nextPoints[1].status).toBe('Confirmed');

    // use_reply + allowOverwrite applies both
    const overwrite = applyApprovedUpdates({
      currentPoints: basePoints,
      currentQuestions: [],
      updates: proposal.updates,
      approvedIds: new Set(['u-manual', 'u-conflict']),
      manuallyEditedIds: new Set(['p1']),
      allowOverwriteIds: new Set(['u-manual']),
      conflictChoices: { 'u-conflict': 'use_reply' },
    });
    expect(overwrite.nextPoints[0].text).toBe('Overwrite attempt.');
    expect(overwrite.nextPoints[1].text).toBe('Add Stripe backend.');
    expect(overwrite.nextPoints[1].quoteSource).toBe('reply');
  });

  it('drops answered questions by topic even when reply uses action: add without matching relatedPointId', () => {
    const replyText =
      'Confirmed pages: 4 pages (Home, Gallery, About, Contact). Confirmed launch date: February 20.';
    const proposal = verifyReplyUpdates(
      {
        summary: 'Pages and launch date confirmed.',
        updates: [
          {
            id: 'u-pages',
            action: 'add',
            category: 'deliverables',
            newText: '4 pages: Home, Gallery, About, Contact.',
            newStatus: 'Confirmed',
            replyQuote: '4 pages (Home, Gallery, About, Contact)',
            reason: 'Explicit page list.',
            contradictsOriginal: false,
          },
          {
            id: 'u-date',
            action: 'add',
            category: 'dates',
            newText: 'Target launch date is February 20.',
            newStatus: 'Confirmed',
            replyQuote: 'February 20',
            reason: 'Exact launch date.',
            contradictsOriginal: false,
          },
        ],
        newQuestions: [],
      },
      replyText,
      basePoints
    );

    const outcome = applyApprovedUpdates({
      currentPoints: basePoints,
      currentQuestions: [
        {
          id: 'q1',
          priority: 'High',
          rank: 1,
          question: 'What specific pages should be included in the website?',
          whyItMatters: 'Need exact page count.',
        },
        {
          id: 'q2',
          priority: 'High',
          rank: 2,
          question: 'What is your specific target launch date instead of ASAP?',
          whyItMatters: 'Need firm calendar date.',
          relatedPointId: 'p1',
        },
        {
          id: 'q3',
          priority: 'Low',
          rank: 3,
          question: 'Should we include custom animations on the hero banner?',
          whyItMatters: 'Clarifies polish scope.',
        },
      ],
      updates: proposal.updates,
      approvedIds: new Set(['u-pages', 'u-date']),
      manuallyEditedIds: new Set(),
      allowOverwriteIds: new Set(),
      conflictChoices: {},
    });

    expect(outcome.nextQuestions).toHaveLength(1);
    expect(outcome.nextQuestions[0].id).toBe('q3');
    expect(outcome.nextQuestions[0].rank).toBe(1);
  });
});
