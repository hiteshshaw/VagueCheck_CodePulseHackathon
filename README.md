<p align="center">
  <img src="./screenshots/splash-intro.jpg" alt="VagueCheck — Verbatim-Checked, Zero Guesswork" width="100%" />
</p>

<h1 align="center">VagueCheck</h1>

<p align="center">
  <strong>Paste a messy client message. Get an honest, ready-to-use project brief before you quote.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19.1-0d6e58?style=flat-square&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.8-0d6e58?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.8" />
  <img src="https://img.shields.io/badge/Vite-6.3-0d6e58?style=flat-square&logo=vite&logoColor=white" alt="Vite 6" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4.1-0d6e58?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Tests-43%2F43_Passing-10b981?style=flat-square&logo=vitest&logoColor=white" alt="43/43 Tests Passing" />
  <img src="https://img.shields.io/badge/Deploy-Vercel-0a0f0d?style=flat-square&logo=vercel&logoColor=white" alt="Vercel" />
</p>

<p align="center">
  <strong>CodePulse Hackathon — Round 2</strong> · Built by <strong>Team Eklavya</strong> (Hitesh Kumar Shaw) · Formerly <em>BriefReady</em> (Round 1)
</p>

---

## Screenshots

| Dark Mode | Light Mode |
| :---: | :---: |
| ![VagueCheck Dark Mode](./screenshots/home-dark.jpg) | ![VagueCheck Light Mode](./screenshots/home-light.jpg) |

---

## What Problem Does It Solve?

Freelancers and small teams often get vague client messages on email, Slack, or WhatsApp — like:
> *"Build a modern website quickly."*

Important details are usually missing: how many pages, what features, who writes the content, the exact deadline, and what counts as done. If you guess these details and quote a price, you end up doing free extra work later.

**VagueCheck fixes this by following one simple rule:**
> **Never treat a guess as a confirmed fact.**

- **Confirmed:** Only things the client clearly wrote, backed by an **exact quote** from their message. (Our code checks every quote — if the AI makes up or changes a quote, it is automatically downgraded to `Unclear`.)
- **Unclear:** Vague words (`modern`, `simple`, `ASAP`, `tight`, `jaldi`, `baad mein`) or statements that clash with each other (like *"no backend"* + *"Stripe payments"*).
- **Missing:** Important project details the client forgot to mention at all.
- **Honest Brief:** The final Brief and Checklist only include **Confirmed** items. Anything open says **`"To be confirmed"`**. If you manually mark an unquoted item as Confirmed, it stays clearly labeled **`"Confirmed by user, not in request"`**.

---

## What Works Right Now (Completed Features)

- **No Login Needed:** Open the site, paste any client message (up to 15,000 characters), or click one of **3 built-in examples** (*Vague*, *Detailed*, *Contradictory*).
- **Quote Readiness Status:** Shows at a glance whether the request is **Ready to quote**, **Needs clarification**, or **Not ready to quote**, along with a 5-point check (*Pages, Features, Content owner, Deadline, Definition of done*).
- **3-Column Workspace (Works on Mobile Too):**
  - **Left — Original Message:** Shows the exact client text with clickable quote highlights, a toggle to highlight vague words, and a section showing any client replies you applied.
  - **Centre — Extracted Points:** Filter by status (`All`, `Confirmed`, `Unclear`, `Missing`), search live, edit any point's text or status, and see contradiction warnings.
  - **Right — Brief, Checklist, Questions & Reply:**
    - **Brief:** Editable title, summary, and notes with only Confirmed points + 1-click Copy.
    - **Checklist:** Interactive checklist of Confirmed deliverables + 1-click Copy.
    - **Questions & Ready-to-Send Message:** Ranked questions for the client plus a ready-to-send **WhatsApp/Slack** or **Formal Email** message you can copy in one click.
    - **Client Reply Loop:** Paste the client's reply → review Old vs. New changes side by side → choose what to do if the reply clashes with the original message → click **Approve** (nothing changes without your approval) → **Undo** anytime.
- **Local History:** Saves your last 10 reviewed briefs in your browser (`localStorage`) so you can switch back to them anytime. No account or database needed.

---

## How It Works

```mermaid
flowchart LR
    A["1. Paste Message<br/>(React + Vite)"] --> B["2. Serverless API<br/>(/api/analyze on Vercel)"]
    B --> C["3. AI Analysis<br/>(Gemini / OpenAI / Claude)"]
    C --> D["4. Code Quote Check<br/>(Verifies every quote & conflict)"]
    D --> E["5. Edit, Copy &<br/>Approve Replies"]
```

---

## Tech Stack

| Part | Tools Used | Why We Used It |
| :--- | :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite | Fast, clean, type-safe web app with no login wall. |
| **Styling** | Tailwind CSS v4, Lucide Icons | Dark & Light themes, clean layout, smooth animations. |
| **Backend** | Vercel Serverless Function (`api/analyze.ts`) | Keeps API keys safely on the server; handles both initial review and client replies. |
| **Validation** | Zod | Checks that AI responses match our exact data shape on both server and browser. |
| **AI Model** | Gemini (`gemini-3.5-flash-lite` default) | Also supports OpenAI and Anthropic via environment variables. |
| **Testing** | Vitest (`43 / 43` tests passing) | Tests quote checking, brief building, reply approval, and API error handling offline. |

---

## Run Locally

### 1. Install packages
```bash
npm install
```

### 2. Add your API key
Copy `.env.example` to `.env.local` and paste your key:
```bash
cp .env.example .env.local
```

```env
GEMINI_API_KEY=your_gemini_api_key_here
# Optional: OPENAI_API_KEY or ANTHROPIC_API_KEY
# Optional: LLM_PROVIDER=gemini
# Optional: LLM_MODEL=gemini-3.5-flash-lite
```

### 3. Start the app
```bash
npm run dev
# or run with Vercel CLI:
npx vercel dev
```

### 4. Run tests & production build
```bash
npm test          # Runs all 43 offline tests
npm run typecheck # Checks TypeScript types
npm run build     # Builds the production app
```

---

## Testing & Reliability

- **43 / 43 Offline Tests Passing** across 5 test files (`api/analyze.test.ts`, `quotes.test.ts`, `features.test.ts`, `reply.test.ts`, `briefBuilder.test.ts`).
- **10-Case Live Gemini Check** *(measures valid HTTP + JSON responses, not a formal accuracy score)*:
  - Valid responses improved from **4/10 → 8/10** after handling `null` fields and adding auto-retry on temporary `503` errors.
  - Schema retries dropped from **6/6 → 0/8**.
  - Average response time improved from **5.8s → 4.5s**.

---

## Privacy & Safety

- **Nothing stored on a server:** No database, no login, no cookies, and no logging of client messages.
- **API keys stay hidden:** Keys are only read on the server (`process.env`), never sent to the browser.
- **Basic abuse protection:** Limits text to 15,000 characters, blocks oversized requests, and includes a basic 15 requests/minute per-IP limit (per warm server instance; for heavy public traffic, pair with Vercel Firewall or Upstash Redis).

---

## What Does Not Work Yet (Honest Limitations)

- **Plain-text copy only:** No downloadable PDF or Markdown file export yet.
- **Text paste only:** Cannot upload `.pdf`/`.eml` files or manually add brand-new points from phone calls yet.
- **Local history only:** History is stored in your browser (`localStorage`), so it does not sync across devices.
- **Live testing focused on Gemini:** OpenAI and Anthropic code is tested offline, not yet benchmarked live.

---

## Planned for Round 3 (3 Major Improvements)

1. **Downloadable PDF & Markdown Sign-Off Pack:** Export a clean client-ready PDF/Markdown brief with the checklist, open `"To be confirmed"` items, and a quote proof section.
2. **Interactive Conflict Resolver:** When a client asks for two clashing things, show clear Option A / Option B choices and add them straight into the client follow-up message.
3. **Accuracy Benchmark (`npm run eval`) + Manual Call Notes:** Add a 20+ test-case accuracy check across Gemini, OpenAI, and Claude, plus a button to manually add requirements agreed on phone calls.

---

## Deploy on Vercel

1. Push this repo to GitHub (`.env.local` is ignored by `.gitignore`).
2. Import the repo on [Vercel](https://vercel.com/new) with Framework Preset set to **Vite**.
3. Add `GEMINI_API_KEY` in **Project Settings → Environment Variables**.
4. Click **Deploy** and test the live URL in an incognito window.
