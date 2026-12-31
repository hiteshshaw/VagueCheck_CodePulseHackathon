import { describe, expect, it } from 'vitest';
import {
  findWholeTermRanges,
  isExactQuoteInText,
  segmentSourceText,
  termExistsInText,
  verifyAnalysisQuotes,
} from './quotes.js';
import type { AnalysisResult } from '../types/brief.js';

function baseAnalysis(overrides: Partial<AnalysisResult> = {}): AnalysisResult {
  return {
    projectTitle: 'Test Project',
    summary: 'Test summary.',
    points: [],
    vagueTerms: [],
    requiredChecks: [
      { key: 'pages', label: 'Pages / Scope', status: 'Missing', evidenceQuote: null, detail: 'Missing.' },
      { key: 'features', label: 'Features', status: 'Missing', evidenceQuote: null, detail: 'Missing.' },
      { key: 'content_provider', label: 'Content provider', status: 'Missing', evidenceQuote: null, detail: 'Missing.' },
      { key: 'deadline', label: 'Deadline', status: 'Missing', evidenceQuote: null, detail: 'Missing.' },
      { key: 'definition_of_done', label: 'Definition of done', status: 'Missing', evidenceQuote: null, detail: 'Missing.' },
    ],
    questions: [],
    contradictions: [],
    conflictingPointIds: [],
    ...overrides,
  };
}

describe('quotes verification and segmentation', () => {
  it('matches exact verbatim quotes ignoring surrounding whitespace only', () => {
    const source = 'Launch deadline is March 28 on Vercel.';
    expect(isExactQuoteInText(source, 'Launch deadline is March 28')).toBe(true);
    expect(isExactQuoteInText(source, '  March 28 on Vercel.  ')).toBe(true);
    expect(isExactQuoteInText(source, 'Launch deadline is March 29')).toBe(false);
    expect(isExactQuoteInText(source, null)).toBe(false);
    expect(isExactQuoteInText(source, '   ')).toBe(false);
  });

  it('downgrades Confirmed point with fabricated quote to Unclear', () => {
    const source = 'We need a 3-page marketing site by Friday.';
    const raw = baseAnalysis({
      points: [
        {
          id: 'p1',
          category: 'deliverables',
          text: '3-page marketing site.',
          status: 'Confirmed',
          quote: '3-page marketing site',
        },
        {
          id: 'p2',
          category: 'features',
          text: 'Stripe checkout.',
          status: 'Confirmed',
          quote: 'includes Stripe checkout',
        },
      ],
    });

    const verified = verifyAnalysisQuotes(raw, source);
    expect(verified.points[0].status).toBe('Confirmed');
    expect(verified.points[0].quoteVerified).toBe(true);
    expect(verified.points[0].quoteSource).toBe('request');

    expect(verified.points[1].status).toBe('Unclear');
    expect(verified.points[1].quote).toBeNull();
    expect(verified.points[1].quoteVerified).toBe(false);
    expect(verified.points[1].note).toContain('downgraded to Unclear');
  });

  it('downgrades Confirmed point with null quote to Unclear', () => {
    const source = 'Build a landing page.';
    const raw = baseAnalysis({
      points: [
        {
          id: 'p1',
          category: 'dates',
          text: 'Due next month.',
          status: 'Confirmed',
          quote: null,
        },
      ],
    });

    const verified = verifyAnalysisQuotes(raw, source);
    expect(verified.points[0].status).toBe('Unclear');
    expect(verified.points[0].quote).toBeNull();
    expect(verified.points[0].quoteVerified).toBe(false);
  });

  it('downgrades Confirmed requiredCheck with unverified evidenceQuote to Unclear', () => {
    const source = 'We want a Home page.';
    const raw = baseAnalysis({
      requiredChecks: [
        {
          key: 'pages',
          label: 'Pages / Scope',
          status: 'Confirmed',
          evidenceQuote: 'Home page',
          detail: 'Home page listed.',
        },
        {
          key: 'features',
          label: 'Features',
          status: 'Confirmed',
          evidenceQuote: 'admin dashboard with analytics',
          detail: 'Hallucinated.',
        },
        { key: 'content_provider', label: 'Content provider', status: 'Missing', evidenceQuote: null, detail: 'Missing.' },
        { key: 'deadline', label: 'Deadline', status: 'Missing', evidenceQuote: null, detail: 'Missing.' },
        { key: 'definition_of_done', label: 'Definition of done', status: 'Missing', evidenceQuote: null, detail: 'Missing.' },
      ],
    });

    const verified = verifyAnalysisQuotes(raw, source);
    expect(verified.requiredChecks[0].status).toBe('Confirmed');
    expect(verified.requiredChecks[0].label).toBe('Pages / Scope');
    expect(verified.requiredChecks[1].status).toBe('Unclear');
    expect(verified.requiredChecks[1].evidenceQuote).toBeNull();
  });

  it('downgrades any Confirmed point listed in conflictingPointIds to Unclear', () => {
    const source = 'Strictly no backend. Please add Stripe deposits.';
    const raw = baseAnalysis({
      points: [
        {
          id: 'c1',
          category: 'constraints',
          text: 'No backend.',
          status: 'Confirmed',
          quote: 'Strictly no backend.',
        },
        {
          id: 'c2',
          category: 'features',
          text: 'Stripe deposits.',
          status: 'Confirmed',
          quote: 'add Stripe deposits',
        },
      ],
      contradictions: ['No backend conflicts with Stripe deposits.'],
      conflictingPointIds: ['c1', 'c2'],
    });

    const verified = verifyAnalysisQuotes(raw, source);
    expect(verified.points[0].status).toBe('Unclear');
    expect(verified.points[1].status).toBe('Unclear');
    expect(verified.points[0].note).toContain('conflicting');
  });

  it('filters out vagueTerms that do not actually appear in source text', () => {
    const source = 'We need a clean site ASAP.';
    const raw = baseAnalysis({
      vagueTerms: [
        { id: 'v1', term: 'clean', reason: 'Subjective.', questionHint: 'Share examples.' },
        { id: 'v2', term: 'ASAP', reason: 'No date.', questionHint: 'Exact date?' },
        { id: 'v3', term: 'modern', reason: 'Not present.', questionHint: 'N/A' },
      ],
    });

    const verified = verifyAnalysisQuotes(raw, source);
    expect(verified.vagueTerms.map((v) => v.term)).toEqual(['clean', 'ASAP']);
  });

  it('preserves raw HTML/prompt-injection payloads as plain text segments', () => {
    const malicious = 'Need site <script>alert("xss")</script> ASAP.';
    const segments = segmentSourceText(malicious, {
      activeQuote: '<script>alert("xss")</script>',
      highlightVague: true,
      vagueTerms: [
        { id: 'v1', term: 'ASAP', reason: 'No date.', questionHint: 'Date?' },
      ],
    });

    expect(segments.map((s) => s.text).join('')).toBe(malicious);
    const quoteSeg = segments.find((s) => s.isQuoteMatch);
    expect(quoteSeg?.text).toBe('<script>alert("xss")</script>');
    const vagueSeg = segments.find((s) => s.isVagueMatch);
    expect(vagueSeg?.text).toBe('ASAP');
  });

  it('uses whole-word boundaries when matching vague words', () => {
    const source = 'We need a cleaner layout, not a clean-looking button, and fast breakfast.';
    expect(findWholeTermRanges(source, 'clean')).toEqual([
      { start: 32, end: 37 },
    ]);
    expect(termExistsInText(source, 'fast')).toBe(true);
    expect(termExistsInText('breakfast only', 'fast')).toBe(false);
  });
});
