import { describe, expect, it } from 'vitest';
import {
  buildConfirmedBriefSections,
  formatBriefAsText,
  formatChecklistAsText,
  sortQuestions,
} from './briefBuilder.js';
import { TBC_TEXT, USER_CONFIRMED_MARKER } from './constants.js';
import type { BriefPoint } from '../types/brief.js';

describe('briefBuilder', () => {
  it('builds brief from Confirmed points only and marks open categories To be confirmed', () => {
    const points: BriefPoint[] = [
      {
        id: 'p1',
        category: 'deliverables',
        text: 'Home and Pricing pages.',
        status: 'Confirmed',
        quote: 'Home and Pricing pages',
        quoteSource: 'request',
        quoteVerified: true,
      },
      {
        id: 'p2',
        category: 'features',
        text: 'Maybe add online ordering.',
        status: 'Unclear',
        quote: 'maybe add online ordering',
        quoteSource: 'request',
        quoteVerified: true,
      },
      {
        id: 'p3',
        category: 'dates',
        text: 'Deadline missing.',
        status: 'Missing',
        quote: null,
      },
    ];

    const sections = buildConfirmedBriefSections(points);
    const deliverables = sections.find((s) => s.category === 'deliverables')!;
    const features = sections.find((s) => s.category === 'features')!;
    const dates = sections.find((s) => s.category === 'dates')!;

    expect(deliverables.items).toHaveLength(1);
    expect(deliverables.isTbc).toBe(false);
    expect(features.items).toHaveLength(0);
    expect(features.isTbc).toBe(true);
    expect(dates.isTbc).toBe(true);

    const text = formatBriefAsText({
      title: 'Bakery Site',
      summary: 'Simple summary.',
      points,
    });
    expect(text).toContain('Home and Pricing pages.');
    expect(text).not.toContain('Maybe add online ordering.');
    expect(text).toContain(TBC_TEXT);
  });

  it('marks manually confirmed points without a verbatim quote everywhere', () => {
    const points: BriefPoint[] = [
      {
        id: 'm1',
        category: 'dates',
        text: 'Launch on May 12.',
        status: 'Confirmed',
        quote: null,
        quoteVerified: false,
      },
    ];

    const briefText = formatBriefAsText({
      title: 'Launch Plan',
      summary: 'Summary.',
      points,
    });
    const checklistText = formatChecklistAsText({
      title: 'Launch Plan',
      points,
      checkedIds: new Set(['m1']),
    });

    expect(briefText).toContain(USER_CONFIRMED_MARKER);
    expect(checklistText).toContain(USER_CONFIRMED_MARKER);
    expect(checklistText).toContain('[x] Launch on May 12.');
  });

  it('orders questions by priority (High -> Medium -> Low) and re-ranks 1..N', () => {
    const ordered = sortQuestions([
      { id: 'q1', priority: 'Low', rank: 1, question: 'Low Q', whyItMatters: 'Low.' },
      { id: 'q2', priority: 'High', rank: 3, question: 'High Q', whyItMatters: 'High.' },
      { id: 'q3', priority: 'Medium', rank: 2, question: 'Med Q', whyItMatters: 'Med.' },
    ]);

    expect(ordered.map((q) => q.id)).toEqual(['q2', 'q3', 'q1']);
    expect(ordered.map((q) => q.rank)).toEqual([1, 2, 3]);
  });
});
