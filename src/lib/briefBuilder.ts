import type {
  BriefPoint,
  Category,
  ClientQuestion,
  RequiredCheckItem,
} from '../types/brief.js';
import { CATEGORY_META, CATEGORY_ORDER, TBC_TEXT, USER_CONFIRMED_MARKER } from './constants.js';

export { USER_CONFIRMED_MARKER };

export interface BriefSection {
  category: Category;
  label: string;
  items: BriefPoint[];
  isTbc: boolean;
}

export function isUserConfirmedWithoutQuote(point: BriefPoint): boolean {
  return point.status === 'Confirmed' && (!point.quote || !point.quote.trim() || point.quoteVerified === false);
}

export function buildConfirmedBriefSections(points: BriefPoint[]): BriefSection[] {
  return CATEGORY_ORDER.map((category) => {
    const items = points.filter((p) => p.category === category && p.status === 'Confirmed');
    return {
      category,
      label: CATEGORY_META[category].label,
      items,
      isTbc: items.length === 0,
    };
  });
}

export function buildChecklistItems(points: BriefPoint[]): BriefPoint[] {
  const categoryRank = new Map<Category, number>(CATEGORY_ORDER.map((cat, idx) => [cat, idx]));
  return points
    .filter((p) => p.status === 'Confirmed')
    .sort((a, b) => (categoryRank.get(a.category) ?? 99) - (categoryRank.get(b.category) ?? 99));
}

export function sortQuestions(questions: ClientQuestion[]): ClientQuestion[] {
  const priorityRank: Record<string, number> = { High: 0, Medium: 1, Low: 2 };
  return [...questions]
    .sort((a, b) => {
      const pDiff = (priorityRank[a.priority] ?? 3) - (priorityRank[b.priority] ?? 3);
      if (pDiff !== 0) return pDiff;
      return a.rank - b.rank;
    })
    .map((q, idx) => ({ ...q, rank: idx + 1 }));
}

export function formatBriefAsText(params: {
  title: string;
  summary: string;
  extraNotes?: string;
  points: BriefPoint[];
}): string {
  const sections = buildConfirmedBriefSections(params.points);
  const lines: string[] = [
    params.title.trim() || 'Untitled Project Brief',
    '='.repeat(Math.min(Math.max((params.title.trim() || 'Untitled Project Brief').length, 16), 60)),
    '',
    'Summary:',
    params.summary.trim() || TBC_TEXT,
    '',
  ];

  for (const section of sections) {
    lines.push(`${section.label}:`);
    if (section.isTbc) {
      lines.push(`- ${TBC_TEXT}`);
    } else {
      for (const item of section.items) {
        const marker = isUserConfirmedWithoutQuote(item) ? ` [${USER_CONFIRMED_MARKER}]` : '';
        const sourceTag = item.quoteSource === 'reply' ? ' [From reply]' : '';
        lines.push(`- ${item.text}${marker}${sourceTag}`);
      }
    }
    lines.push('');
  }

  if (params.extraNotes?.trim()) {
    lines.push('Additional Notes:');
    lines.push(params.extraNotes.trim());
    lines.push('');
  }

  lines.push('Note: Only Confirmed points are included above. Open items are marked "To be confirmed".');
  return lines.join('\n').trim();
}

export function formatChecklistAsText(params: {
  title: string;
  points: BriefPoint[];
  checkedIds: ReadonlySet<string>;
}): string {
  const items = buildChecklistItems(params.points);
  const lines: string[] = [
    `${params.title.trim() || 'Project'} — Confirmed Checklist`,
    '',
  ];

  if (items.length === 0) {
    lines.push(`- ${TBC_TEXT}`);
    return lines.join('\n');
  }

  for (const item of items) {
    const done = params.checkedIds.has(item.id) ? 'x' : ' ';
    const marker = isUserConfirmedWithoutQuote(item) ? ` [${USER_CONFIRMED_MARKER}]` : '';
    lines.push(`- [${done}] ${item.text} (${CATEGORY_META[item.category].shortLabel})${marker}`);
  }

  return lines.join('\n');
}

export function formatQuestionsAsText(params: {
  title: string;
  questions: ClientQuestion[];
}): string {
  const ordered = sortQuestions(params.questions);
  const lines: string[] = [
    `${params.title.trim() || 'Project'} — Follow-up Questions for Client`,
    '',
  ];

  if (ordered.length === 0) {
    lines.push('No open questions right now.');
    return lines.join('\n');
  }

  for (const q of ordered) {
    lines.push(`${q.rank}. [${q.priority}] ${q.question}`);
    lines.push(`   Why it matters: ${q.whyItMatters}`);
  }

  return lines.join('\n');
}

export type ReadinessLevel = 'ready' | 'needs' | 'blocked';

export interface Readiness {
  level: ReadinessLevel;
  title: string;
  detail: string;
}

/**
 * Evidence-based quote readiness. Derived only from real counts (no invented score).
 */
export function computeReadiness(params: {
  points: BriefPoint[];
  requiredChecks: RequiredCheckItem[];
  openConflictCount: number;
}): Readiness {
  const confirmed = params.points.filter((p) => p.status === 'Confirmed').length;
  const unclear = params.points.filter((p) => p.status === 'Unclear').length;
  const missing = params.points.filter((p) => p.status === 'Missing').length;
  const checksConfirmed = params.requiredChecks.filter((c) => c.status === 'Confirmed').length;
  const checksTotal = Math.max(params.requiredChecks.length, 5);

  if (params.openConflictCount > 0) {
    return {
      level: 'blocked',
      title: 'Not ready to quote',
      detail: `${params.openConflictCount} unresolved contradiction${params.openConflictCount === 1 ? '' : 's'} · ${checksConfirmed}/${checksTotal} checks confirmed`,
    };
  }

  if (confirmed === 0) {
    return {
      level: 'blocked',
      title: 'Not ready to quote',
      detail: `No confirmed facts yet · ${checksConfirmed}/${checksTotal} checks confirmed`,
    };
  }

  if (checksConfirmed >= checksTotal) {
    return {
      level: 'ready',
      title: 'Ready to quote',
      detail:
        unclear + missing > 0
          ? `${checksConfirmed}/${checksTotal} checks confirmed · 0 conflicts · ${unclear + missing} minor open item${unclear + missing === 1 ? '' : 's'}`
          : `${checksConfirmed}/${checksTotal} checks confirmed · 0 conflicts`,
    };
  }

  return {
    level: 'needs',
    title: 'Needs clarification',
    detail: `${checksConfirmed}/${checksTotal} checks confirmed · ${unclear} unclear · ${missing} missing`,
  };
}

export type ClientMessageTone = 'chat' | 'email';

export function formatClientMessage(params: {
  title: string;
  questions: ClientQuestion[];
  tone: ClientMessageTone;
}): string {
  const ordered = sortQuestions(params.questions);
  const project = params.title.trim() || 'your project';

  if (ordered.length === 0) {
    return params.tone === 'chat'
      ? `Hi! Thanks for sharing the details for ${project}. I have everything I need for now — I'll get back to you with the quote shortly.`
      : `Hi [Client name],\n\nThanks for sharing the details for ${project}. I have everything I need to proceed and will send over the quote shortly.\n\nBest regards,\n[Your name]`;
  }

  if (params.tone === 'chat') {
    const lines = ordered.map((q, idx) => `${idx + 1}. ${q.question}`);
    return [
      `Hi! Thanks for the details on ${project}. Before I send the quote, could you confirm a few quick things?`,
      '',
      ...lines,
      '',
      "Once I have these, I'll get back to you right away. Thanks!",
    ].join('\n');
  }

  const blocks = ordered.map((q, idx) => `${idx + 1}. ${q.question}\n   (Why I'm asking: ${q.whyItMatters})`);
  return [
    `Subject: Quick questions before I quote — ${project}`,
    '',
    'Hi [Client name],',
    '',
    `Thank you for sending over the details for ${project}. To give you an accurate scope, timeline, and quote, could you please confirm the following?`,
    '',
    ...blocks,
    '',
    "Once I have your answers, I'll send the quote and a confirmed project brief for your sign-off.",
    '',
    'Best regards,',
    '[Your name]',
  ].join('\n');
}
