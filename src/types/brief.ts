import { z } from 'zod';

const optionalStringFromNullish = z
  .string()
  .nullish()
  .transform((value) => (value === null ? undefined : value));

export const CategorySchema = z.enum([
  'deliverables',
  'features',
  'constraints',
  'dates',
  'responsibilities',
]);
export type Category = z.infer<typeof CategorySchema>;

export const PointStatusSchema = z.enum(['Confirmed', 'Unclear', 'Missing']);
export type PointStatus = z.infer<typeof PointStatusSchema>;

export const RequiredCheckKeySchema = z.enum([
  'pages',
  'features',
  'content_provider',
  'deadline',
  'definition_of_done',
]);
export type RequiredCheckKey = z.infer<typeof RequiredCheckKeySchema>;

export const PrioritySchema = z.enum(['High', 'Medium', 'Low']);
export type Priority = z.infer<typeof PrioritySchema>;

export const QuoteSourceSchema = z.enum(['request', 'reply']);
export type QuoteSource = z.infer<typeof QuoteSourceSchema>;

export const BriefPointSchema = z.object({
  id: z.string().min(1),
  category: CategorySchema,
  text: z.string().min(1),
  status: PointStatusSchema,
  quote: z.string().nullable(),
  quoteSource: QuoteSourceSchema.optional(),
  note: optionalStringFromNullish,
  quoteVerified: z.boolean().optional(),
});
export type BriefPoint = z.infer<typeof BriefPointSchema>;

export const VagueTermSchema = z.object({
  id: z.string().min(1),
  term: z.string().min(1),
  reason: z.string().min(1),
  questionHint: z.string().min(1),
});
export type VagueTerm = z.infer<typeof VagueTermSchema>;

export const RequiredCheckItemSchema = z.object({
  key: RequiredCheckKeySchema,
  label: z.string().min(1),
  status: PointStatusSchema,
  evidenceQuote: z.string().nullable(),
  detail: z.string().min(1),
  updatedByReply: z.boolean().optional(),
});
export type RequiredCheckItem = z.infer<typeof RequiredCheckItemSchema>;

export const ClientQuestionSchema = z.object({
  id: z.string().min(1),
  priority: PrioritySchema,
  rank: z.number().int().positive(),
  question: z.string().min(1),
  whyItMatters: z.string().min(1),
  relatedPointId: optionalStringFromNullish,
});
export type ClientQuestion = z.infer<typeof ClientQuestionSchema>;

export const AnalysisResultSchema = z.object({
  projectTitle: z.string().min(1),
  summary: z.string().min(1),
  points: z.array(BriefPointSchema),
  vagueTerms: z.array(VagueTermSchema),
  requiredChecks: z.array(RequiredCheckItemSchema).length(5),
  questions: z.array(ClientQuestionSchema),
  contradictions: z.array(z.string()).default([]),
  conflictingPointIds: z.array(z.string()).default([]),
});
export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;

export const ProposedUpdateSchema = z.object({
  id: z.string().min(1),
  action: z.enum(['update', 'add']),
  targetPointId: optionalStringFromNullish,
  category: CategorySchema,
  newText: z.string().min(1),
  newStatus: PointStatusSchema,
  replyQuote: z.string().min(1),
  reason: z.string().min(1),
  contradictsOriginal: z.boolean().default(false),
  conflictSummary: optionalStringFromNullish,
  quoteVerified: z.boolean().optional(),
});
export type ProposedUpdate = z.infer<typeof ProposedUpdateSchema>;

export const ReplyAnalysisResultSchema = z.object({
  summary: z.string().min(1),
  updates: z.array(ProposedUpdateSchema),
  newQuestions: z.array(ClientQuestionSchema).default([]),
});
export type ReplyAnalysisResult = z.infer<typeof ReplyAnalysisResultSchema>;

export type ConflictChoice = 'keep_original' | 'use_reply' | 'mark_unclear';

export interface ActiveHighlight {
  quote: string;
  label?: string;
  pointId?: string;
  source?: QuoteSource;
}

export interface AppliedReply {
  id: string;
  text: string;
  timestamp: string;
}

export interface SampleRequest {
  id: string;
  label: string;
  shortDesc: string;
  channel: string;
  rawText: string;
  result: AnalysisResult;
}
