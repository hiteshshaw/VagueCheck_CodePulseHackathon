import type { AnalysisResult, BriefPoint, RequiredCheckItem, VagueTerm } from '../types/brief.js';
import { REQUIRED_CHECK_META, REQUIRED_CHECK_ORDER } from './constants.js';

export interface TextSegment {
  text: string;
  isQuoteMatch: boolean;
  isVagueMatch: boolean;
  vagueTerm?: VagueTerm;
}

export function isExactQuoteInText(sourceText: string, quote: string | null | undefined): boolean {
  if (!quote) return false;
  const trimmed = quote.trim();
  if (!trimmed) return false;
  return sourceText.includes(trimmed);
}

function normalizeSmartPunctuation(value: string): string {
  return value
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/[\u2013\u2014]/g, '-');
}

function collapseWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

export function diagnoseQuoteMismatch(
  sourceText: string,
  quote: string | null | undefined,
  sourceLabel: 'request' | 'reply' = 'request'
): string {
  const trimmed = quote?.trim() ?? '';
  if (!trimmed) {
    return `No verbatim quote was provided from the ${sourceLabel}; downgraded to Unclear.`;
  }
  if (normalizeSmartPunctuation(sourceText).includes(normalizeSmartPunctuation(trimmed))) {
    return `Quote differs only in punctuation/smart quotes from the ${sourceLabel}; downgraded to Unclear.`;
  }
  if (collapseWhitespace(sourceText).includes(collapseWhitespace(trimmed))) {
    return `Quote differs only in line breaks or spacing from the ${sourceLabel}; downgraded to Unclear.`;
  }
  if (sourceText.toLowerCase().includes(trimmed.toLowerCase())) {
    return `Quote differs only in capitalization from the ${sourceLabel}; downgraded to Unclear.`;
  }
  if (
    collapseWhitespace(normalizeSmartPunctuation(sourceText)).toLowerCase().includes(
      collapseWhitespace(normalizeSmartPunctuation(trimmed)).toLowerCase()
    )
  ) {
    return `Quote differs in punctuation, spacing, or casing from the ${sourceLabel}; downgraded to Unclear.`;
  }
  return `Quote could not be verified verbatim (paraphrased or absent in ${sourceLabel}); downgraded to Unclear.`;
}

function appendNote(existing: string | undefined, addition: string): string {
  if (!existing || !existing.trim()) return addition;
  if (existing.includes(addition)) return existing;
  return `${existing} ${addition}`;
}

export function findWholeTermRanges(
  text: string,
  rawTerm: string
): Array<{ start: number; end: number }> {
  const term = rawTerm.trim();
  if (!term) return [];

  const lowerText = text.toLowerCase();
  const lowerTerm = term.toLowerCase();
  const ranges: Array<{ start: number; end: number }> = [];

  const isWordChar = (ch: string | undefined) => !!ch && /[a-z0-9_]/i.test(ch);
  const startsWithWord = isWordChar(term[0]);
  const endsWithWord = isWordChar(term[term.length - 1]);

  let searchFrom = 0;
  while (searchFrom <= lowerText.length - lowerTerm.length) {
    const idx = lowerText.indexOf(lowerTerm, searchFrom);
    if (idx === -1) break;
    const end = idx + lowerTerm.length;
    const before = idx > 0 ? text[idx - 1] : undefined;
    const after = end < text.length ? text[end] : undefined;

    const leftOk = !startsWithWord || !isWordChar(before);
    const rightOk = !endsWithWord || !isWordChar(after);

    if (leftOk && rightOk) {
      ranges.push({ start: idx, end });
    }
    searchFrom = idx + 1;
  }

  return ranges;
}

export function termExistsInText(text: string, term: string): boolean {
  return findWholeTermRanges(text, term).length > 0;
}

export function verifyAnalysisQuotes(raw: AnalysisResult, sourceText: string): AnalysisResult {
  const conflictingIds = new Set(raw.conflictingPointIds ?? []);

  const points: BriefPoint[] = raw.points.map((point) => {
    const trimmedQuote = point.quote?.trim() || null;

    if (point.status === 'Missing') {
      return {
        ...point,
        quote: trimmedQuote && isExactQuoteInText(sourceText, trimmedQuote) ? trimmedQuote : null,
        quoteSource: 'request',
        quoteVerified: trimmedQuote ? isExactQuoteInText(sourceText, trimmedQuote) : false,
      };
    }

    const verified = isExactQuoteInText(sourceText, trimmedQuote);
    let nextStatus = point.status;
    let nextNote = point.note;

    if (!verified) {
      const diagnostic = diagnoseQuoteMismatch(sourceText, trimmedQuote, 'request');
      if (nextStatus === 'Confirmed') {
        nextStatus = 'Unclear';
        nextNote = appendNote(nextNote, diagnostic);
      } else {
        nextNote = appendNote(
          nextNote,
          diagnostic.replace('; downgraded to Unclear.', '.')
        );
      }
    }

    if (conflictingIds.has(point.id) && nextStatus === 'Confirmed') {
      nextStatus = 'Unclear';
      nextNote = appendNote(
        nextNote,
        'Flagged as conflicting with another statement in the request; downgraded to Unclear.'
      );
    }

    return {
      ...point,
      status: nextStatus,
      quote: verified ? trimmedQuote : null,
      quoteSource: 'request',
      quoteVerified: verified,
      note: nextNote,
    };
  });

  const requiredByKey = new Map<string, RequiredCheckItem>();
  for (const item of raw.requiredChecks) {
    requiredByKey.set(item.key, item);
  }

  const requiredChecks: RequiredCheckItem[] = REQUIRED_CHECK_ORDER.map((key) => {
    const meta = REQUIRED_CHECK_META[key];
    const item = requiredByKey.get(key);
    if (!item) {
      return {
        key,
        label: meta.label,
        status: 'Missing',
        evidenceQuote: null,
        detail: `${meta.prompt} — not mentioned in the request.`,
      };
    }

    const trimmedQuote = item.evidenceQuote?.trim() || null;
    if (item.status === 'Missing') {
      return {
        ...item,
        label: meta.label,
        evidenceQuote: trimmedQuote && isExactQuoteInText(sourceText, trimmedQuote) ? trimmedQuote : null,
      };
    }

    const verified = isExactQuoteInText(sourceText, trimmedQuote);
    if (!verified) {
      return {
        ...item,
        label: meta.label,
        status: item.status === 'Confirmed' ? 'Unclear' : item.status,
        evidenceQuote: null,
        detail: `${item.detail} (Evidence quote could not be verified verbatim.)`,
      };
    }

    return {
      ...item,
      label: meta.label,
      evidenceQuote: trimmedQuote,
    };
  });

  const seenVagueTerms = new Set<string>();
  const vagueTerms = raw.vagueTerms.filter((item) => {
    const key = item.term.trim().toLowerCase();
    if (!key || seenVagueTerms.has(key)) return false;
    if (!termExistsInText(sourceText, item.term)) return false;
    seenVagueTerms.add(key);
    return true;
  });

  const priorityOrder: Record<string, number> = { High: 0, Medium: 1, Low: 2 };
  const questions = [...raw.questions]
    .sort((a, b) => {
      const pDiff = (priorityOrder[a.priority] ?? 3) - (priorityOrder[b.priority] ?? 3);
      if (pDiff !== 0) return pDiff;
      return a.rank - b.rank;
    })
    .map((q, index) => ({
      ...q,
      rank: index + 1,
    }));

  return {
    ...raw,
    points,
    requiredChecks,
    vagueTerms,
    questions,
    contradictions: raw.contradictions ?? [],
    conflictingPointIds: raw.conflictingPointIds ?? [],
  };
}

export function segmentSourceText(
  sourceText: string,
  options: {
    activeQuote?: string | null;
    vagueTerms?: VagueTerm[];
    highlightVague?: boolean;
  }
): TextSegment[] {
  if (!sourceText) return [];

  const activeQuote = options.activeQuote?.trim() || '';
  const quoteRanges: Array<{ start: number; end: number }> = [];

  if (activeQuote) {
    let idx = sourceText.indexOf(activeQuote);
    while (idx !== -1) {
      quoteRanges.push({ start: idx, end: idx + activeQuote.length });
      idx = sourceText.indexOf(activeQuote, idx + activeQuote.length);
    }
  }

  const vagueRanges: Array<{ start: number; end: number; term: VagueTerm }> = [];
  if (options.highlightVague && options.vagueTerms?.length) {
    const sortedTerms = [...options.vagueTerms].sort((a, b) => b.term.length - a.term.length);
    for (const term of sortedTerms) {
      for (const r of findWholeTermRanges(sourceText, term.term)) {
        vagueRanges.push({ ...r, term });
      }
    }
  }

  const boundaries = new Set<number>([0, sourceText.length]);
  for (const r of quoteRanges) {
    boundaries.add(r.start);
    boundaries.add(r.end);
  }
  for (const r of vagueRanges) {
    boundaries.add(r.start);
    boundaries.add(r.end);
  }

  const sortedPoints = Array.from(boundaries).sort((a, b) => a - b);
  const segments: TextSegment[] = [];

  for (let i = 0; i < sortedPoints.length - 1; i++) {
    const start = sortedPoints[i];
    const end = sortedPoints[i + 1];
    if (start >= end) continue;

    const isQuoteMatch = quoteRanges.some((r) => start >= r.start && end <= r.end);
    const matchingVague = vagueRanges.find((r) => start >= r.start && end <= r.end);

    segments.push({
      text: sourceText.slice(start, end),
      isQuoteMatch,
      isVagueMatch: !!matchingVague,
      vagueTerm: matchingVague?.term,
    });
  }

  return segments;
}
