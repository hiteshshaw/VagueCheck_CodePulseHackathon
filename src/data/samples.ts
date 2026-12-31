import { AnalysisResultSchema, type SampleRequest } from '../types/brief.js';
import { verifyAnalysisQuotes } from '../lib/quotes.js';

const VAGUE_BAKERY_TEXT = `Hey! We want a modern, simple website for our bakery, Hearth & Crumb.
It should look nice and fresh, maybe with a menu page and a way for people to order later.
Can we get this done quickly? We'd love to launch ASAP so we can promote the weekend boxes.
I'll send some photos and ideas when I get a chance.`;

const DETAILED_SAAS_TEXT = `Subject: Ledgerly 3-page marketing site

Hi, we need a 3-page marketing site for Ledgerly:
1. Home page with hero, 3 feature blocks, and footer.
2. Pricing page with a monthly/annual toggle across 3 tiers (Starter, Growth, Scale).
3. Book a Demo page with an embedded Calendly scheduler.

Constraints: Deploy on Vercel using a static build with no CMS.
Content: Maya will send final copy and SVG illustrations by March 10.
Launch: Hard launch deadline is March 28.
QA / Done: Tested on latest Chrome and Safari desktop.
One open item: we're unsure whether to include customer logos yet.`;

const CONTRADICTORY_CLINIC_TEXT = `Subject: Clinic website refresh

Hi team — we need a quick refresh of our clinic website before next Friday.
Strictly no new features or backend work; keep it completely static to match our tight budget.
Also please include a patient booking calendar that takes Stripe deposits and syncs to our clinic Google Calendar.
Our receptionist might send updated service descriptions if she has time.`;

const RAW_SAMPLES: Array<Omit<SampleRequest, 'result'> & { result: SampleRequest['result'] }> = [
  {
    id: 'vague-bakery',
    label: 'Vague',
    shortDesc: 'Bakery chat',
    channel: 'WhatsApp / Slack',
    rawText: VAGUE_BAKERY_TEXT,
    result: {
      projectTitle: 'Hearth & Crumb Bakery Website',
      summary:
        'A brief chat request asking for a bakery website, but page scope, ordering, assets, and launch timing are all vague or missing.',
      points: [
        {
          id: 'b1',
          category: 'deliverables',
          text: 'Website for Hearth & Crumb bakery.',
          status: 'Confirmed',
          quote: 'website for our bakery, Hearth & Crumb',
          quoteSource: 'request',
        },
        {
          id: 'b2',
          category: 'deliverables',
          text: 'Menu page is tentative ("maybe with a menu page").',
          status: 'Unclear',
          quote: 'maybe with a menu page',
          quoteSource: 'request',
        },
        {
          id: 'b3',
          category: 'features',
          text: 'Ordering capability deferred as "order later" without flow details.',
          status: 'Unclear',
          quote: 'a way for people to order later',
          quoteSource: 'request',
        },
        {
          id: 'b4',
          category: 'constraints',
          text: 'Visual direction described only as "modern, simple", "nice and fresh".',
          status: 'Unclear',
          quote: 'modern, simple website',
          quoteSource: 'request',
        },
        {
          id: 'b5',
          category: 'dates',
          text: 'Requested "quickly" and "ASAP" with no concrete calendar date.',
          status: 'Unclear',
          quote: 'launch ASAP',
          quoteSource: 'request',
        },
        {
          id: 'b6',
          category: 'responsibilities',
          text: 'Client offered to send photos and ideas "when I get a chance".',
          status: 'Unclear',
          quote: "I'll send some photos and ideas when I get a chance",
          quoteSource: 'request',
        },
        {
          id: 'b7',
          category: 'constraints',
          text: 'No definition of done, browser targets, or sign-off criteria stated.',
          status: 'Missing',
          quote: null,
          quoteSource: 'request',
        },
      ],
      vagueTerms: [
        {
          id: 'vt-b1',
          term: 'modern',
          reason: 'Subjective aesthetic label with no concrete visual reference.',
          questionHint: 'Can you share 2–3 bakery websites whose look you like?',
        },
        {
          id: 'vt-b2',
          term: 'simple',
          reason: 'Does not specify page count or layout complexity.',
          questionHint: 'How many pages should v1 include?',
        },
        {
          id: 'vt-b3',
          term: 'nice',
          reason: 'Unmeasurable quality word.',
          questionHint: 'What tone or brand feel should visitors get?',
        },
        {
          id: 'vt-b4',
          term: 'fresh',
          reason: 'Subjective style descriptor.',
          questionHint: 'Do you already have brand colours and typography?',
        },
        {
          id: 'vt-b5',
          term: 'maybe',
          reason: 'Signals unconfirmed scope.',
          questionHint: 'Is the menu page required for launch or optional?',
        },
        {
          id: 'vt-b6',
          term: 'later',
          reason: 'Unclear whether ordering belongs in v1 or a future phase.',
          questionHint: 'Should ordering be out of scope for v1?',
        },
        {
          id: 'vt-b7',
          term: 'quickly',
          reason: 'No duration or delivery milestone.',
          questionHint: 'What exact launch date do you need?',
        },
        {
          id: 'vt-b8',
          term: 'ASAP',
          reason: 'Urgent phrase without a real calendar deadline.',
          questionHint: 'Which weekend promotion are you targeting?',
        },
      ],
      requiredChecks: [
        {
          key: 'pages',
          label: 'Pages / Scope',
          status: 'Unclear',
          evidenceQuote: 'maybe with a menu page',
          detail: 'Only a tentative menu page is mentioned; final page list is unconfirmed.',
        },
        {
          key: 'features',
          label: 'Features',
          status: 'Unclear',
          evidenceQuote: 'a way for people to order later',
          detail: 'Ordering is hinted at for later with no checkout or pickup rules.',
        },
        {
          key: 'content_provider',
          label: 'Content provider',
          status: 'Unclear',
          evidenceQuote: "I'll send some photos and ideas when I get a chance",
          detail: 'Photos are promised without a date; final copy ownership is unspecified.',
        },
        {
          key: 'deadline',
          label: 'Deadline',
          status: 'Unclear',
          evidenceQuote: 'launch ASAP',
          detail: 'No exact calendar date given—only "quickly" and "ASAP".',
        },
        {
          key: 'definition_of_done',
          label: 'Definition of done',
          status: 'Missing',
          evidenceQuote: null,
          detail: 'No acceptance criteria, QA targets, or approval process stated.',
        },
      ],
      questions: [
        {
          id: 'bq1',
          priority: 'High',
          rank: 1,
          question: 'Which exact pages do you need for launch (e.g. Home, Menu, Contact), and is the menu page confirmed for v1?',
          whyItMatters: 'Locks down the deliverable count before quoting or starting design.',
          relatedPointId: 'b2',
        },
        {
          id: 'bq2',
          priority: 'High',
          rank: 2,
          question: 'Is online ordering for weekend boxes in v1 or strictly a later phase?',
          whyItMatters: 'Online ordering adds payments, fulfillment, and backend work.',
          relatedPointId: 'b3',
        },
        {
          id: 'bq3',
          priority: 'High',
          rank: 3,
          question: 'What exact calendar date do you want to launch by?',
          whyItMatters: '"ASAP" cannot be scheduled without a real target date.',
          relatedPointId: 'b5',
        },
        {
          id: 'bq4',
          priority: 'Medium',
          rank: 4,
          question: 'Who is writing the final copy, and by what date can you share photos and brand assets?',
          whyItMatters: 'Content delays directly push out the launch timeline.',
          relatedPointId: 'b6',
        },
        {
          id: 'bq5',
          priority: 'Low',
          rank: 5,
          question: 'Can you share 2–3 reference sites that match what "modern, simple, and fresh" means to you?',
          whyItMatters: 'Replaces subjective adjectives with concrete visual direction.',
          relatedPointId: 'b4',
        },
      ],
      contradictions: [],
      conflictingPointIds: [],
    },
  },
  {
    id: 'detailed-saas',
    label: 'Detailed',
    shortDesc: 'Ledgerly email',
    channel: 'Email',
    rawText: DETAILED_SAAS_TEXT,
    result: {
      projectTitle: 'Ledgerly 3-Page Marketing Site',
      summary:
        'Well-scoped email specifying three pages, key interactions, Vercel static hosting, Maya as content owner with a March 10 handoff, a March 28 launch, and desktop QA targets.',
      points: [
        {
          id: 'd1',
          category: 'deliverables',
          text: 'Home page with hero, 3 feature blocks, and footer.',
          status: 'Confirmed',
          quote: 'Home page with hero, 3 feature blocks, and footer.',
          quoteSource: 'request',
        },
        {
          id: 'd2',
          category: 'deliverables',
          text: 'Pricing page covering 3 tiers (Starter, Growth, Scale).',
          status: 'Confirmed',
          quote: 'Pricing page with a monthly/annual toggle across 3 tiers (Starter, Growth, Scale).',
          quoteSource: 'request',
        },
        {
          id: 'd3',
          category: 'deliverables',
          text: 'Book a Demo page.',
          status: 'Confirmed',
          quote: 'Book a Demo page with an embedded Calendly scheduler.',
          quoteSource: 'request',
        },
        {
          id: 'd4',
          category: 'features',
          text: 'Monthly/annual billing toggle across the 3 pricing tiers.',
          status: 'Confirmed',
          quote: 'a monthly/annual toggle across 3 tiers (Starter, Growth, Scale)',
          quoteSource: 'request',
        },
        {
          id: 'd5',
          category: 'features',
          text: 'Embedded Calendly scheduler on Book a Demo page.',
          status: 'Confirmed',
          quote: 'embedded Calendly scheduler',
          quoteSource: 'request',
        },
        {
          id: 'd6',
          category: 'constraints',
          text: 'Static build deployed on Vercel with no CMS.',
          status: 'Confirmed',
          quote: 'Deploy on Vercel using a static build with no CMS.',
          quoteSource: 'request',
        },
        {
          id: 'd7',
          category: 'responsibilities',
          text: 'Maya provides final copy and SVG illustrations by March 10.',
          status: 'Confirmed',
          quote: 'Maya will send final copy and SVG illustrations by March 10.',
          quoteSource: 'request',
        },
        {
          id: 'd8',
          category: 'dates',
          text: 'Hard launch deadline is March 28.',
          status: 'Confirmed',
          quote: 'Hard launch deadline is March 28.',
          quoteSource: 'request',
        },
        {
          id: 'd9',
          category: 'constraints',
          text: 'Definition of done: tested on latest Chrome and Safari desktop.',
          status: 'Confirmed',
          quote: 'Tested on latest Chrome and Safari desktop.',
          quoteSource: 'request',
        },
        {
          id: 'd10',
          category: 'deliverables',
          text: 'Customer logos section is currently undecided.',
          status: 'Unclear',
          quote: "we're unsure whether to include customer logos yet.",
          quoteSource: 'request',
        },
      ],
      vagueTerms: [
        {
          id: 'vt-d1',
          term: 'unsure',
          reason: 'Customer logos scope is not finalized.',
          questionHint: 'Should we include a customer logo strip in v1 or leave it out?',
        },
      ],
      requiredChecks: [
        {
          key: 'pages',
          label: 'Pages / Scope',
          status: 'Confirmed',
          evidenceQuote: '3-page marketing site for Ledgerly',
          detail: 'Home, Pricing, and Book a Demo are explicitly listed.',
        },
        {
          key: 'features',
          label: 'Features',
          status: 'Confirmed',
          evidenceQuote: 'a monthly/annual toggle across 3 tiers (Starter, Growth, Scale)',
          detail: 'Monthly/annual pricing toggle and Calendly embed are specified.',
        },
        {
          key: 'content_provider',
          label: 'Content provider',
          status: 'Confirmed',
          evidenceQuote: 'Maya will send final copy and SVG illustrations by March 10.',
          detail: 'Maya owns copy and SVGs with a March 10 handoff date.',
        },
        {
          key: 'deadline',
          label: 'Deadline',
          status: 'Confirmed',
          evidenceQuote: 'Hard launch deadline is March 28.',
          detail: 'Concrete calendar launch date of March 28.',
        },
        {
          key: 'definition_of_done',
          label: 'Definition of done',
          status: 'Confirmed',
          evidenceQuote: 'Tested on latest Chrome and Safari desktop.',
          detail: 'Browser QA target is clearly defined for desktop.',
        },
      ],
      questions: [
        {
          id: 'dq1',
          priority: 'Medium',
          rank: 1,
          question: 'Should we include the customer logo strip at launch, and if so, can Maya send approved logo SVGs by March 10?',
          whyItMatters: 'Avoids leaving an unfinished section before the March 28 launch.',
          relatedPointId: 'd10',
        },
        {
          id: 'dq2',
          priority: 'Low',
          rank: 2,
          question: 'Do you also want mobile browser QA (iOS Safari / Android Chrome) added to the acceptance criteria?',
          whyItMatters: 'Current QA explicitly lists desktop browsers only.',
          relatedPointId: 'd9',
        },
      ],
      contradictions: [],
      conflictingPointIds: [],
    },
  },
  {
    id: 'contradictory-clinic',
    label: 'Contradictory',
    shortDesc: 'Clinic thread',
    channel: 'Email thread',
    rawText: CONTRADICTORY_CLINIC_TEXT,
    result: {
      projectTitle: 'Clinic Website Refresh',
      summary:
        'Request directly contradicts itself: it mandates strictly static/no-backend work while also requesting Stripe deposits and Google Calendar booking sync.',
      points: [
        {
          id: 'c1',
          category: 'dates',
          text: 'Target launch is "before next Friday" (relative date, no calendar date).',
          status: 'Unclear',
          quote: 'before next Friday',
          quoteSource: 'request',
        },
        {
          id: 'c2',
          category: 'constraints',
          text: 'Requests strictly no new features or backend work.',
          status: 'Unclear',
          quote: 'Strictly no new features or backend work',
          quoteSource: 'request',
        },
        {
          id: 'c3',
          category: 'constraints',
          text: 'Requires a completely static site.',
          status: 'Unclear',
          quote: 'keep it completely static',
          quoteSource: 'request',
        },
        {
          id: 'c4',
          category: 'features',
          text: 'Requests a patient booking calendar taking Stripe deposits.',
          status: 'Unclear',
          quote: 'patient booking calendar that takes Stripe deposits',
          quoteSource: 'request',
        },
        {
          id: 'c5',
          category: 'features',
          text: 'Requires syncing bookings to the clinic Google Calendar.',
          status: 'Unclear',
          quote: 'syncs to our clinic Google Calendar',
          quoteSource: 'request',
        },
        {
          id: 'c6',
          category: 'constraints',
          text: 'Budget described only as "tight" without a range.',
          status: 'Unclear',
          quote: 'our tight budget',
          quoteSource: 'request',
        },
        {
          id: 'c7',
          category: 'responsibilities',
          text: 'Updated service copy is conditional on receptionist availability.',
          status: 'Unclear',
          quote: 'Our receptionist might send updated service descriptions if she has time.',
          quoteSource: 'request',
        },
        {
          id: 'c8',
          category: 'deliverables',
          text: 'No exact page list or definition of done specified.',
          status: 'Missing',
          quote: null,
          quoteSource: 'request',
        },
      ],
      vagueTerms: [
        {
          id: 'vt-c1',
          term: 'quick',
          reason: 'Subjective timeline descriptor.',
          questionHint: 'How many workdays are available before your target date?',
        },
        {
          id: 'vt-c2',
          term: 'tight',
          reason: 'No numeric budget ceiling provided.',
          questionHint: 'What is the maximum budget approved for this refresh?',
        },
        {
          id: 'vt-c3',
          term: 'might',
          reason: 'Conditional ownership without a guaranteed handoff.',
          questionHint: 'Should we reuse existing copy if updates are delayed?',
        },
      ],
      requiredChecks: [
        {
          key: 'pages',
          label: 'Pages / Scope',
          status: 'Missing',
          evidenceQuote: null,
          detail: 'Exact pages to refresh are not listed.',
        },
        {
          key: 'features',
          label: 'Features',
          status: 'Unclear',
          evidenceQuote: 'patient booking calendar that takes Stripe deposits',
          detail: 'Booking, Stripe, and Google Calendar conflict with the static/no-backend rule.',
        },
        {
          key: 'content_provider',
          label: 'Content provider',
          status: 'Unclear',
          evidenceQuote: 'Our receptionist might send updated service descriptions if she has time.',
          detail: 'Conditional ownership with no delivery date.',
        },
        {
          key: 'deadline',
          label: 'Deadline',
          status: 'Unclear',
          evidenceQuote: 'before next Friday',
          detail: 'Relative phrase rather than an explicit calendar date.',
        },
        {
          key: 'definition_of_done',
          label: 'Definition of done',
          status: 'Missing',
          evidenceQuote: null,
          detail: 'No acceptance criteria or QA process stated.',
        },
      ],
      questions: [
        {
          id: 'cq1',
          priority: 'High',
          rank: 1,
          question: 'Should this release stay completely static with no backend, or should we include the Stripe deposit booking calendar with Google Calendar sync?',
          whyItMatters: 'Stripe payments and live calendar sync directly contradict the no-backend constraint.',
          relatedPointId: 'c4',
        },
        {
          id: 'cq2',
          priority: 'High',
          rank: 2,
          question: 'What exact calendar date does "next Friday" refer to, and does that hold if booking integrations are included?',
          whyItMatters: 'Clarifies the actual deadline and tests feasibility.',
          relatedPointId: 'c1',
        },
        {
          id: 'cq3',
          priority: 'High',
          rank: 3,
          question: 'What is your numeric budget cap for the refresh?',
          whyItMatters: '"Tight budget" helps decide between a static embed vs. custom backend.',
          relatedPointId: 'c6',
        },
        {
          id: 'cq4',
          priority: 'Medium',
          rank: 4,
          question: 'If the receptionist cannot send updated copy in time, should we publish with the current service descriptions?',
          whyItMatters: 'Prevents the deadline from slipping over unconfirmed copy.',
          relatedPointId: 'c7',
        },
      ],
      contradictions: [
        'Static/no-backend rule conflicts with Stripe deposits and Google Calendar sync: processing payments and syncing calendars require server-side logic or a third-party booking platform.',
      ],
      conflictingPointIds: ['c2', 'c3', 'c4', 'c5'],
    },
  },
];

export const SAMPLE_REQUESTS: SampleRequest[] = RAW_SAMPLES.map((sample) => {
  const parsed = AnalysisResultSchema.parse(sample.result);
  return {
    ...sample,
    result: verifyAnalysisQuotes(parsed, sample.rawText),
  };
});

export const SAMPLE_REPLIES: Record<string, string> = {
  'vague-bakery':
    'Confirmed pages for v1 are Home, Menu, and Contact. Skip online ordering for now — we will add that in phase 2. Hard launch date is June 14. I will send final photos and copy by June 1.',
  'detailed-saas':
    'Skip the customer logo strip for launch so we stay on schedule. Please also test on iOS Safari mobile in addition to Chrome and Safari desktop.',
  'contradictory-clinic':
    'Good catch — keep v1 completely static with no backend and link our booking button out to our existing Google Calendar appointment page. No Stripe deposits for now. Maximum budget is $2,500 and launch date is next Friday, April 24.',
};
