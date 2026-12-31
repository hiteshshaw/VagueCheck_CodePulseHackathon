<p align="center">
  <img src="./screenshots/splash-intro.jpg" alt="VagueCheck — Verbatim-Checked, Zero Guesswork" width="100%" />
</p>

<h1 align="center">VagueCheck</h1>

<p align="center">
  <strong>Turn one vague client email, Slack, or WhatsApp message into an honest, verbatim-verified project brief — before you quote.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19.1-0d6e58?style=flat-square&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.8-0d6e58?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.8" />
  <img src="https://img.shields.io/badge/Vite-6.3-0d6e58?style=flat-square&logo=vite&logoColor=white" alt="Vite 6" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4.1-0d6e58?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Vitest-43%2F43_Passing-10b981?style=flat-square&logo=vitest&logoColor=white" alt="43/43 Tests Passing" />
  <img src="https://img.shields.io/badge/Deploy-Vercel_Serverless-0a0f0d?style=flat-square&logo=vercel&logoColor=white" alt="Vercel Serverless" />
</p>

<p align="center">
  <strong>CodePulse Hackathon — Round 2 Submission</strong> · Built by <strong>Team Eklavya</strong> (Hitesh Kumar Shaw) · Formerly <em>BriefReady</em> (Round 1 Plan)
</p>

---

## Interface Preview

| Dark Mode (Obsidian Pine Glass) | Light Mode (Sage-Mist High Contrast) |
| :---: | :---: |
| ![VagueCheck Dark Mode Start Screen](./screenshots/home-dark.jpg) | ![VagueCheck Light Mode Start Screen](./screenshots/home-light.jpg) |

---

## The Problem & Target Users

**Users:** Independent freelancers (designers, developers, copywriters) and small studios/agencies who receive messy, incomplete, or contradictory project requests over email, Slack, or WhatsApp.

When a client writes *"Build a modern website quickly"*, guessing the hidden scope (page count, features, content owner, exact deadline, definition of done) causes misaligned expectations, scope creep, and unpaid rework.

### Core Honesty Rule — Never Present an Assumption as a Fact

VagueCheck enforces four strict invariants in deterministic TypeScript on **both** the server and client:

1. **`Confirmed`** — Only unambiguous facts backed by an **exact verbatim substring quote** in the source text (`source.includes(quote)`). Any fabricated or paraphrased quote is automatically downgraded to `Unclear`.
2. **`Unclear`** — Subjective, unmeasurable, conditional, or contradictory wording (`modern`, `simple`, `ASAP`, `tight`, `maybe`, Hinglish `jaldi`, `baad mein`, or clashing requirements like *"strictly static"* vs. *"Stripe deposits"*).
3. **`Missing`** — Expected project essentials absent from the request (`quote: null`).
4. **Confirmed-Only Outputs** — The generated **Brief** and **Deliverables Checklist** include `Confirmed` points **only**. Open categories explicitly display **`"To be confirmed"`**. Any point manually promoted to `Confirmed` by the user without a verbatim quote stays visibly stamped **`"Confirmed by user, not in request"`** everywhere (card, brief, checklist, and copied plain text).

---

## Completed Features

- **Zero-Login Start Screen & 3 Built-In Samples:** Paste any client message (up to `15,000` characters) or test immediately with **Vague** (Bakery chat), **Detailed** (Ledgerly SaaS email), and **Contradictory** (Clinic thread) examples.
- **Quote Readiness Score & 5-Area Completeness Check:** Live status badge (*Ready to quote* / *Needs clarification* / *Not ready to quote*) plus a compact 5-dot check covering **Pages / Scope**, **Features**, **Content provider**, **Deadline**, and **Definition of done**.
- **3-Column Evidence Workspace (Responsive Mobile Tabs):**
  - **Left (`SourcePane`):** Original request rendered safely as plain React JSX (zero `dangerouslySetInnerHTML`) with clickable quote highlights, a toggleable vague-word detector, and an applied **Client Replies** section with clickable `From reply` provenance.
  - **Centre (`PointsPane`):** Gliding status filter tabs (`All`, `Confirmed`, `Unclear`, `Missing`), live `SearchExpand` filter, contradiction alert banner, collapsible 5-area check, inline point editing, and portal-anchored status picker.
  - **Right (`RightPane`):**
    - **Brief:** Editable title, summary, extra notes, Confirmed-only grouped points, `"To be confirmed"` placeholders, and 1-click Copy.
    - **Checklist:** Interactive Confirmed-only deliverables checklist with progress bar and 1-click Copy.
    - **Questions & Ready-to-Send Message:** Priority-ranked client questions (`High` / `Medium` / `Low`) with *"Why it matters"* rationale, guaranteed coverage for every Unclear/Missing item, and a 1-click **WhatsApp/Slack** or **Formal Email** follow-up message composer.
    - **Approval-Gated Reply Loop (`ReplyPanel`):** Paste the client's reply → review side-by-side **Current vs. Proposed** diffs with verbatim `From reply` quotes → manual-edit overwrite guard checkbox → **3-way conflict chooser** (*Keep original* / *Use client reply* / *Mark Unclear*) → explicit **Approve / Skip** controls → multi-step **Undo** snapshot stack.
- **Browser-Local History:** Automatically saves up to 10 recent reviews in `localStorage` with instant reload and 1-click clear — zero accounts, zero database, zero server storage.

---

## Architecture & Honesty Verification Pipeline

```mermaid
flowchart LR
    A["Browser SPA<br/>React 19 + TypeScript + Vite"] -->|POST /api/analyze| B["Vercel Serverless<br/>api/analyze.ts (NodeNext ESM)"]
    B --> C["Security & Abuse Guard<br/>15 req/min IP Limiter · 120KB Cap<br/>XML Tag Escaping · no-store"]
    C --> D["Multi-LLM Adapter<br/>Gemini 3.5 Flash Lite (default)<br/>OpenAI · Anthropic"]
    D --> E["Deterministic Honesty Gate<br/>Zod Schema · Verbatim Quote Check<br/>Conflict Downgrade · Q Coverage"]
    E -->|Verified JSON| F["Client Defense-in-Depth<br/>Re-runs Zod + Quote Verifier<br/>Confirmed-Only Brief & Reply Diff"]
```

### Tech Stack & Key Engineering Decisions

| Layer | Technology | Key Implementation Detail |
| :--- | :--- | :--- |
| **Frontend** | React 19.1, TypeScript 5.8, Vite 6.3 | Strict TS (`noUnusedLocals`, `noUnusedParameters`); plain-JSX text segmentation (XSS-safe). |
| **Styling & Motion** | Tailwind CSS v4.1, Lucide Icons | Obsidian Pine Dark + Sage-Mist Light modes (`@custom-variant dark`), 8 custom reduced-motion-safe primitives (`SlidingTabBar`, `OriginMenu` via `createPortal`, `SquashToggle`, `SearchExpand`, `MagneticButton`, `VelocityTiltCard`, `WorkspaceSkeleton` handoff, `ScrollReveal`). |
| **Data Contracts** | Zod 3.25 (`src/types/brief.ts`) | Shared schema across server & client; `.nullish().transform()` normalizes LLM `null` optionals to `undefined`. |
| **Serverless API** | Vercel Function (`api/analyze.ts`) | Single `POST /api/analyze` endpoint supporting both `analyze` and `reply` modes; `tsconfig.api.json` enforces `NodeNext` ESM with explicit `.js` relative imports. |
| **AI Providers** | Gemini (default), OpenAI, Anthropic | Native `fetch` (zero SDK bloat); Gemini `responseSchema` enforces JSON shape; 22s server / 48s client `AbortController` timeouts; 1x JSON/Zod repair retry; 1x `700ms` transient `503` retry. |
| **Testing** | Vitest 5.1 (`43 / 43` tests) | 100% offline mocked unit & handler tests across 5 test files. |

---

## Local Setup & Running

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables (server-side only)
Copy `.env.example` to `.env.local` and add at least one provider key:
```bash
cp .env.example .env.local
```

```env
# Set at least one server-side API key (NEVER use a VITE_ prefix)
GEMINI_API_KEY=your_gemini_api_key_here
# OPENAI_API_KEY=
# ANTHROPIC_API_KEY=

# Optional overrides:
# LLM_PROVIDER=gemini   # gemini | openai | anthropic
# LLM_MODEL=gemini-3.5-flash-lite
```

### 3. Run locally
```bash
# Option A: Vite dev server (includes dev-only server-side /api/analyze middleware)
npm run dev

# Option B: Full Vercel local runtime
npx vercel dev
```

### 4. Typecheck, test, and build
```bash
npm test          # Runs all 43 offline Vitest tests
npm run typecheck # Runs tsc -b --noEmit (checks src/, vite.config.ts, and NodeNext api/)
npm run build     # Production tsc -b && vite build
```

---

## Testing & Reliability Benchmark

### Offline Automated Test Suite (`43 / 43` Passing)

| Test Suite | Tests | Coverage |
| :--- | :---: | :--- |
| `api/analyze.test.ts` | 21 | Provider defaults, fence stripping, `429` burst limiter + `Retry-After`, `413` caps, `405`/`400`/`503`/`504`, prompt-injection XML escaping, `null` optionals, JSON retry, `503` retry, conflict downgrade, and full `mode: 'reply'` flow. |
| `src/lib/quotes.test.ts` | 8 | Verbatim matching, fabricated/null quote downgrades, `conflictingPointIds` downgrade, XSS-safe plain-text segmentation, word-boundary vague-word matching. |
| `src/lib/features.test.ts` | 7 | Quote Readiness scoring, WhatsApp/Email Ready-to-Send message formatting, clickable reply highlighting, quote mismatch diagnostics. |
| `src/lib/reply.test.ts` | 4 | Reply quote verification, invalid `targetPointId` fallback, approve-only apply + Undo snapshot, manual-edit overwrite guard, 3-way conflict choices. |
| `src/lib/briefBuilder.test.ts` | 3 | Confirmed-only brief & `"To be confirmed"`, `"Confirmed by user, not in request"` stamp, ranked question ordering. |

### 10-Case Live Gemini Reliability Benchmark

> **Important honesty note:** This benchmark measures **valid HTTP + Zod schema reliability** across 10 diverse real-world requests — it is **not** a formal human-labeled classification accuracy score.

| Metric | Before Hardening | After Hardening (`.nullish()` + `responseSchema` + `503` Retry) |
| :--- | :---: | :---: |
| Valid HTTP + Schema Responses | `4 / 10` | **`8 / 10`** (2× improvement) |
| Null-Field Schema Retries | `6 / 6` (100%) | **`0 / 8`** (0%) |
| Avg. Successful Latency | `5,822 ms` | **`4,528 ms`** (-22%) |

---

## Privacy, Security & Abuse Protection

- **Zero storage or logging:** No database, no authentication, no analytics, no cookies, and zero server-side logging of client requests or replies. API responses set `Cache-Control: no-store`.
- **Key isolation:** API keys are read strictly from `process.env` inside `api/analyze.ts` (and server-side `loadEnv` in Vite dev middleware). Zero `VITE_` secret variables exist anywhere in `src/`.
- **Prompt-injection isolation:** Untrusted client messages and replies are wrapped in XML tags (`<client_request>`, `<client_reply>`) with closing-tag escaping before hitting the model, while verbatim quote verification runs against the untouched original string.
- **Abuse protection & known limit:** `api/analyze.ts` enforces a `120 KB` raw body cap, `15,000`-character text cap, and an in-memory per-IP sliding-window burst limiter (`15 req / 60s`, returning `429` with `Retry-After`). Because serverless instances do not share memory across cold starts, this limiter is **best-effort per warm instance** — for strict public-URL enforcement at scale, pair it with **Vercel Firewall** or **Upstash Redis**.

---

## Accessibility & Motion Safety

- Status badges always pair **icon + text label + color** (never color alone).
- Full keyboard support across `SlidingTabBar` (`ArrowLeft`/`ArrowRight`/`Home`/`End`), `OriginMenu` (`ArrowUp`/`ArrowDown`/`Escape`), `SearchExpand` (`Escape` to clear & collapse), and global `Escape` to clear active quote highlights.
- All pointer-driven and kinetic animations respect `@media (prefers-reduced-motion: reduce)` and `(pointer: coarse)`.

---

## Honest Current Limitations & Round 3 Roadmap

### Known Limitations (Round 2)
- **Plain-text copy only:** No downloadable formatted PDF or Markdown sign-off pack yet.
- **Pasted text only:** No `.pdf`/`.eml` file upload or manual *"Add custom point"* button for verbal/phone-call notes yet.
- **Browser-local history only:** By design (no login/DB), history stays in `localStorage` on the current browser.
- **Live testing focused on Gemini:** OpenAI and Anthropic adapters are unit-tested offline; live multi-provider accuracy evals are planned for Round 3.

### Round 3 — Three Major Non-Cosmetic Improvements
1. **Formatted PDF & Markdown Sign-Off Pack with Quote Appendix:** Client-side export containing the Confirmed-only Brief, Deliverables Checklist, `"To be confirmed"` open register, and verbatim quote provenance table.
2. **Interactive Contradiction Resolver & Scope Trade-Off Builder:** Generates structured Option A / Option B trade-off cards when requirements clash and inserts the client-facing decision prompt directly into the Ready-to-Send message.
3. **Auditable `npm run eval` Harness + Call-Notes Manual Point Entry:** A 20+ golden-case evaluation suite measuring real label precision/recall across Gemini, OpenAI, and Claude, plus manual point creation stamped `"Added by user (call/notes)"` and distributed rate limiting via Vercel Firewall / Upstash Redis.

---

## AI Tools & Models Used

- **Runtime AI Analysis:** Google Gemini (`gemini-3.5-flash-lite` default), with provider adapters for OpenAI (`gpt-6.2-sol`) and Anthropic (`claude-sonnet-5-6`).
- **Development Assistance:** AI coding and planning assistants were used for architecture planning, TypeScript/React implementation, and test scaffolding, with all core honesty verifiers and test assertions manually verified.

---

## Deploying to Vercel

1. Push this repository to GitHub (`.env.local` is excluded via `.gitignore`).
2. Import the repository in [Vercel](https://vercel.com/new) (Framework Preset: **Vite**).
3. In **Project Settings → Environment Variables**, add `GEMINI_API_KEY` (and optionally `LLM_PROVIDER` / `LLM_MODEL`).
4. Deploy — `vercel.json` automatically configures `api/analyze.ts` with `maxDuration: 60`.
5. Test the live URL in an **incognito window** to verify zero sign-in friction.
