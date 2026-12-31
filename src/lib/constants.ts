import type { Category, RequiredCheckKey } from '../types/brief.js';

export const MAX_REQUEST_LENGTH = 15_000;
export const TBC_TEXT = 'To be confirmed';
export const USER_CONFIRMED_MARKER = 'Confirmed by user, not in request';

export const CATEGORY_ORDER: readonly Category[] = [
  'deliverables',
  'features',
  'constraints',
  'dates',
  'responsibilities',
] as const;

export const CATEGORY_META: Record<
  Category,
  { label: string; shortLabel: string; description: string }
> = {
  deliverables: {
    label: 'Deliverables & Pages',
    shortLabel: 'Deliverables',
    description: 'Concrete pages, screens, documents, or assets being built',
  },
  features: {
    label: 'Features & Flows',
    shortLabel: 'Features',
    description: 'Interactive behaviours, integrations, forms, or automations',
  },
  constraints: {
    label: 'Constraints & Stack',
    shortLabel: 'Constraints',
    description: 'Tech stack, hosting, browser targets, budget, or out-of-scope rules',
  },
  dates: {
    label: 'Dates & Deadlines',
    shortLabel: 'Dates',
    description: 'Handoff dates, review milestones, and launch deadlines',
  },
  responsibilities: {
    label: 'Responsibilities',
    shortLabel: 'Ownership',
    description: 'Who supplies copy, assets, approvals, and final sign-off',
  },
};

export const REQUIRED_CHECK_ORDER: readonly RequiredCheckKey[] = [
  'pages',
  'features',
  'content_provider',
  'deadline',
  'definition_of_done',
] as const;

export const REQUIRED_CHECK_META: Record<RequiredCheckKey, { label: string; prompt: string }> = {
  pages: {
    label: 'Pages / Scope',
    prompt: 'Exact pages, screens, or deliverables included',
  },
  features: {
    label: 'Features',
    prompt: 'Required interactive functionality and integrations',
  },
  content_provider: {
    label: 'Content provider',
    prompt: 'Who supplies final copy, images, and brand assets',
  },
  deadline: {
    label: 'Deadline',
    prompt: 'Specific calendar date or milestone schedule',
  },
  definition_of_done: {
    label: 'Definition of done',
    prompt: 'Acceptance criteria, browser QA, or sign-off standard',
  },
};

export const COMMON_VAGUE_WORDS: readonly string[] = [
  'modern',
  'simple',
  'clean',
  'nice',
  'fresh',
  'quickly',
  'soon',
  'asap',
  'maybe',
  'tight',
  'later',
  'polish',
  'minimal',
  'sleek',
  'fast',
  'friendly',
  'baad mein',
  'jaldi',
  'ekdum',
  'thoda',
] as const;
