# Pathforge

**AI roadmaps and career-transition analysis, mapped to the week.**

Pathforge turns a learning goal into a sequenced, build-first roadmap — or takes your existing skills and shows
exactly what carries into a new field, what gaps block you, and how to close them. Every plan is structured JSON,
validated end to end, saved to your account, and exportable as a PDF or Markdown file.

Built with Next.js 16, React 19, Clerk, MongoDB, and a provider-agnostic LLM layer (Z.ai GLM Flash, Groq, Cerebras,
Google Gemini, any OpenAI-compatible endpoint, or a local Ollama model).

---

## Table of contents

- [What it does](#what-it-does)
- [Feature overview](#feature-overview)
- [Tech stack](#tech-stack)
- [How it works](#how-it-works)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [1. Install dependencies](#1-install-dependencies)
  - [2. Configure MongoDB](#2-configure-mongodb)
  - [3. Configure Clerk](#3-configure-clerk)
  - [4. Configure an AI provider](#4-configure-an-ai-provider)
  - [5. Run the app](#5-run-the-app)
- [Configuration reference](#configuration-reference)
- [Using the app](#using-the-app)
- [API reference](#api-reference)
- [Data model](#data-model)
- [Authentication and accounts](#authentication-and-accounts)
- [Generation pipeline](#generation-pipeline)
- [Quotas, limits, and performance](#quotas-limits-and-performance)
- [Scripts and checks](#scripts-and-checks)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [Security and privacy](#security-and-privacy)
- [Known limitations](#known-limitations)

---

## What it does

Pathforge has two modes.

**Roadmap mode** — describe the skill or role you want, your starting point, weekly hours, and total weeks. You get
a week-by-week plan with:

- 3–6 phases with durations, objectives, and the skills each phase covers
- Concrete, hour-sized tasks with checkboxes and account-backed progress
- One primary course/docs set and a community per phase, each with a reason
- A build for every phase, plus an objective checkpoint before moving on
- Milestones with observable proof, and a portfolio-grade final project
- Success metrics, the pitfalls most likely to derail _you_, and what to do after the plan ends

**Career-transition mode** — provide your current role, experience, real skills, target role, and constraints. You
get a full transition analysis:

- A **feasibility verdict** (0–100), an honest timeline to hireable, and the reasoning behind it
- A **transfer audit**: each existing skill classified as _direct_, _strong adjacency_, or _partial_, with where it
  helps in the target field and how to evidence it on a CV or in an interview
- A **gap analysis** ranked critical / important / nice-to-have, with weeks-to-close and a concrete plan
- **Bridge roles** that are realistic now and shorten the path
- Risks with mitigations, quick wins for this week
- Copy-ready **positioning**: narrative, headline, resume bullets, and ATS keywords
- A roadmap built around the gaps rather than a generic curriculum

Both modes support PDF export, Markdown export, copy-to-clipboard, a per-account library, and per-task progress
tracking.

---

## Feature overview

| Area | What is included |
| --- | --- |
| Generation | Roadmap and career-transition modes, both schema-validated |
| Accounts | Clerk sign-in/sign-up, Google/GitHub/email/etc. configured in Clerk |
| Persistence | MongoDB-backed plans and user records, scoped to the signed-in user |
| Free tier | Three generations per account (shared across both modes) |
| Progress | Task checkboxes saved automatically to the account |
| Library | List, open, resume, and delete saved plans; completion ring per plan |
| Exports | Multi-page A4 PDF rendered server-side, Markdown download, copy plan text |
| Providers | Z.ai GLM Flash, Groq, Cerebras, Gemini, OpenAI-compatible, Ollama |
| Resilience | Model fallbacks, one validation-repair pass, request watchdog, quota release on failure |
| UI | Dark, responsive interface built with Tailwind CSS 4; no UI component library |

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16.4 (App Router, Route Handlers, Node.js runtime) |
| UI | React 19.2, TypeScript 5, Tailwind CSS 4 |
| Auth | Clerk (`@clerk/nextjs` 7.10) |
| Database | MongoDB (`mongodb` driver 7.9); Atlas M0 is sufficient |
| Validation | Zod 4.6 |
| AI | `@google/genai` for Gemini; `fetch` for OpenAI-compatible endpoints |
| PDF | `pdf-lib` (no headless browser) |
| Fonts | Inter and Instrument Serif via `next/font` |
| Icons | Inline SVG components (no icon dependency) |

---

## How it works

```
Browser
  │  Clerk session cookie
  ▼
proxy.ts (Clerk middleware)
  │
  ├── Pages: /, /library, /library/[id], /account, /sign-in, /sign-up
  │
  └── Route handlers (/api/*)
        │
        ├── getSessionUser() ──► Clerk auth() + currentUser()
        │                          │
        │                          └──► MongoDB users collection
        │                               (lazy provisioning, email linking)
        │
        ├── reserveGeneration() ──► users.usedGenerations (pre-charged, released on failure)
        │
        ├── build prompt ──► generateStructured()
        │                     ├── Gemini: native responseJsonSchema
        │                     └── OpenAI-compatible: schema embedded in prompt + JSON mode
        │                     ├── Zod validation
        │                     ├── trim oversized arrays
        │                     └── one self-repair pass
        │
        └── createPlan() ──► MongoDB plans collection
```

The model never writes directly to the UI. It returns a JSON object that must satisfy the Zod schema; the parsed and
normalized data is what gets saved and rendered.

### Structured output, not parsing

- The Zod schema in `lib/schemas.ts` is the single source of truth for both prompt constraints and response
  validation.
- For Gemini, `z.toJSONSchema()` produces `responseJsonSchema` passed to the API. For OpenAI-compatible endpoints,
  the schema is embedded in the prompt because their JSON mode is schema-less.
- If validation fails, the app retries once with the validation errors fed back to the model.
- Arrays that only exceed a maximum length are trimmed (Gemini rejects `minItems`/`maxItems` in response schemas);
  arrays below the minimum trigger the repair pass.
- Unparseable output fails loudly with a `BAD_OUTPUT` error rather than rendering partially broken data.

### Budget integrity

The learner's actual `hoursPerWeek` and `durationWeeks` overwrite the model's values on the server for roadmap
generation, so a plan cannot silently promise more time than the person has.

### Quota integrity

A free generation is reserved atomically **before** the model call. If generation or saving fails, the slot is
released. Two tabs cannot spend the same last slot.

---

## Project structure

```
.
├── app/
│   ├── layout.tsx                     Root layout: ClerkProvider, header, footer, fonts
│   ├── page.tsx                       Landing page + generator
│   ├── globals.css                    Tailwind theme, panels, buttons, fields
│   ├── icon.svg                       App icon
│   ├── account/page.tsx               Profile, usage, plan, sign-out (server-protected)
│   ├── library/
│   │   ├── page.tsx                   Library page shell
│   │   └── [id]/page.tsx              Saved plan page shell
│   ├── login/page.tsx                 Legacy redirect to /sign-in
│   ├── sign-in/[[...sign-in]]/page.tsx  Clerk sign-in
│   ├── sign-up/[[...sign-up]]/page.tsx  Clerk sign-up
│   └── api/
│       ├── roadmap/route.ts           POST: generate and save a roadmap
│       ├── transition/route.ts        POST: generate and save a transition analysis
│       ├── plans/
│       │   ├── route.ts               GET: list the current user's plans
│       │   └── [id]/
│       │       ├── route.ts           GET / PATCH / DELETE a single plan
│       │       └── pdf/route.ts       GET: render a plan as PDF
│       ├── me/route.ts                GET: current user, quota, plan count
│       └── status/route.ts            GET: provider configuration status
├── components/
│   ├── Generator.tsx                  Both forms, validation, loading state, quota meter
│   ├── ResultView.tsx                 Result header, progress, exports, delete
│   ├── RoadmapView.tsx                Phases, tasks, resources, milestones, capstone
│   ├── TransitionView.tsx             Verdict, transfer audit, gaps, positioning
│   ├── Library.tsx                    Saved-plan grid and deletion
│   ├── SavedPlan.tsx                  Loads one saved plan by id
│   ├── UpgradePanel.tsx               Pricing + placeholder checkout dialog
│   └── ui.tsx                         Shared icons, pills, progress ring, copy button
├── lib/
│   ├── schemas.ts                     Zod output schemas + JSON Schema conversion
│   ├── types.ts                       Form types + server-side request validation
│   ├── prompts.ts                     System and user prompts
│   ├── llm.ts                         Provider selection, transports, retries, repair
│   ├── db.ts                          Mongo client, collections, indexes
│   ├── auth.ts                        Clerk session → MongoDB user
│   ├── plans.ts                       Plan CRUD and API shapes
│   ├── quota.ts                       Free-generation reservation and release
│   ├── rateLimit.ts                   In-memory per-IP limiter
│   ├── pdf.ts                         A4 PDF renderer (pdf-lib)
│   ├── markdown.ts                    Markdown export
│   └── storage.ts                     Browser-side plans API client
├── proxy.ts                           Clerk middleware (Next.js 16 proxy convention)
├── next.config.ts                     React strict mode
├── postcss.config.mjs                 Tailwind PostCSS plugin
├── .env.example                       Documented environment template
└── package.json
```

---

## Getting started

### Prerequisites

- **Node.js 20.9 or newer** (an LTS release is recommended)
- **npm** (the repository includes `package-lock.json`)
- A free **MongoDB Atlas** account, or any reachable MongoDB instance
- A **Clerk** application
- An AI provider key (Z.ai is free and needs no card), or a local **Ollama** install

### 1. Install dependencies

```bash
npm install
```

### 2. Configure MongoDB

1. Create a free M0 cluster at <https://www.mongodb.com/cloud/atlas/register>.
2. Open **Connect → Drivers** and copy the `mongodb+srv://…` connection string.
3. In Atlas, add your current IP under **Network Access** (or allow the deployment's egress range).
4. Put the string in `.env.local`:

```env
MONGODB_URI=mongodb+srv://user:password@cluster.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB=pathforge
```

`MONGODB_DB` is optional and defaults to `pathforge`. Collections and indexes are created lazily on first use, so no
migration step is required for a fresh database.

### 3. Configure Clerk

1. Create an application at <https://dashboard.clerk.com>.
2. Copy the publishable and secret keys from **API keys**:

```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
```

3. Choose the sign-in methods you want (email, Google, GitHub, …) in the Clerk Dashboard.
4. For production, switch to the application's production instance and use `pk_live_…` / `sk_live_…` keys, and add
   your deployed domain to Clerk's allowed origins.

The app mounts Clerk's prebuilt UI at `/sign-in` and `/sign-up`. Optional route overrides are available:

```env
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
```

`/login` is kept as a backwards-compatible redirect. It accepts a safe relative `next` parameter:

```
/login?next=/library  →  /sign-in?redirect_url=%2Flibrary
```

### 4. Configure an AI provider

Pick one provider. Z.ai's GLM Flash models are the free default; Groq and Cerebras are much faster but capped per day;
Gemini has a free tier; Ollama runs locally with no request quota.

#### Z.ai GLM Flash (default, free)

Get a key at <https://z.ai/manage-apikey/apikey-list>.

```env
ZAI_API_KEY=your_key_here
```

The app calls `glm-4.5-flash` and falls back to `glm-4.7-flash`. Both are free ($0 input and output, no card). The free
tier is throttled to roughly one request at a time rather than a daily budget, so a plan may need a retry if another
request is running. Thinking mode is disabled on these requests because it exceeds the generation budget. Expect about
1–2 minutes for a roadmap and 3–4 minutes for a transition analysis.

Pin a different GLM model with `AI_MODEL`.

#### Groq (fast free tier)

```env
GROQ_API_KEY=your_key_here
AI_PROVIDER=groq
AI_MODEL=openai/gpt-oss-120b
```

Key: <https://console.groq.com/keys>. Free tier is roughly 200k tokens/day. The base URL is fixed to
`https://api.groq.com/openai/v1`.

#### Cerebras (fast free tier)

```env
AI_PROVIDER=cerebras
CEREBRAS_API_KEY=your_key_here
AI_MODEL=gpt-oss-120b
```

Key: <https://cloud.cerebras.ai>. Free tier is roughly 1M tokens/day. The base URL is fixed to
`https://api.cerebras.ai/v1`.

#### Google Gemini

```env
GEMINI_API_KEY=your_key_here
```

Key: <https://aistudio.google.com/apikey>. If `GEMINI_MODEL` is unset, the app tries `gemini-3.8-flash`,
`gemini-3.7-flash`, `gemini-3.6-flash`, and `gemini-3.5-flash` in order. `GEMINI_BASE_URL` can point the SDK at a proxy
or gateway.

#### Local Ollama (no request limit)

```bash
ollama pull qwen2.5:7b
```

```env
AI_PROVIDER=ollama
AI_MODEL=qwen2.5:7b
```

`AI_BASE_URL` defaults to `http://localhost:11434/v1` for Ollama.

#### Any OpenAI-compatible endpoint

Works with OpenRouter, LM Studio, vLLM, or a hosted gateway:

```env
AI_PROVIDER=openai
AI_BASE_URL=https://openrouter.ai/api/v1
AI_API_KEY=your_key_here
AI_MODEL=your-model-id
```

`AI_JSON_MODE=false` disables `response_format: { type: "json_object" }` for endpoints that reject it. The app also
falls back automatically once if the endpoint returns a 400 mentioning `response_format`, `json_object`, or `json mode`.

### 5. Run the app

```bash
npm run dev
```

Open <http://localhost:3000>. Restart the dev server after changing environment variables.

The dev script uses **Webpack** (`next dev --webpack`) because Turbopack's dev manifest renames intermittently fail
with `EPERM` on Windows (a known Next.js 16 issue). Production builds still use Turbopack.

---

## Configuration reference

### Core variables

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `MONGODB_URI` | Yes | — | MongoDB connection string. Must start with `mongodb://` or `mongodb+srv://`. |
| `MONGODB_DB` | No | `pathforge` | Database name. |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes | — | Clerk publishable key (safe for the browser). |
| `CLERK_SECRET_KEY` | Yes | — | Clerk secret key (server only). Never expose this. |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | No | `/sign-in` | Optional Clerk sign-in route override. |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | No | `/sign-up` | Optional Clerk sign-up route override. |

### Provider variables

| Variable | Used by | Default | Notes |
| --- | --- | --- | --- |
| `AI_PROVIDER` | All | auto-detect | `zai`, `groq`, `cerebras`, `gemini`, `openai`, or `ollama` (plus aliases). |
| `ZAI_API_KEY` | Z.ai | — | Also accepts `Z_AI_API_KEY`. Free key, no card. |
| `GROQ_API_KEY` | Groq | — | Free tier, no card. |
| `CEREBRAS_API_KEY` | Cerebras | — | Free tier, no card. |
| `GEMINI_API_KEY` | Gemini | — | `GOOGLE_API_KEY` is also accepted. |
| `AI_MODEL` | Z.ai, Groq, Cerebras, OpenAI-compatible, Ollama | provider-specific | Pins the model. For Z.ai it is prepended to the GLM fallback list. |
| `AI_BASE_URL` | OpenAI-compatible, Ollama, Z.ai | provider-specific | For `openai` it is required; for `ollama` it defaults to localhost; for `zai` it overrides the base URL. |
| `AI_API_KEY` | OpenAI-compatible | — | Bearer token for hosted OpenAI-compatible endpoints. Ollama needs no key. |
| `AI_JSON_MODE` | OpenAI-compatible | `true` | Set to `false` if the endpoint rejects `response_format`. |
| `GEMINI_MODEL` | Gemini | `gemini-3.8-flash` | Prepended to the Gemini fallback list. |
| `GEMINI_BASE_URL` | Gemini | — | Optional proxy/gateway base URL. |

### Provider selection order

If `AI_PROVIDER` is set explicitly, it wins (unknown values fall through to auto-detection). With it unset, the app
chooses the first configured option in this order:

1. **Groq** — if `GROQ_API_KEY` exists
2. **Cerebras** — if `CEREBRAS_API_KEY` exists
3. **Z.ai** — if `ZAI_API_KEY` (or `Z_AI_API_KEY`) exists
4. **Gemini** — if `GEMINI_API_KEY` or `GOOGLE_API_KEY` exists
5. **OpenAI-compatible** — if `AI_BASE_URL` exists
6. **Z.ai** — fallback; returns a clear "no provider configured" error if there is no key

Provider aliases: `openai` / `compatible` / `openai-compatible` / `ollama` all use the OpenAI-compatible transport;
`zai` / `z.ai` / `glm` / `zhipu` all use Z.ai.

Model fallback behavior:

| Provider | Models tried in order |
| --- | --- |
| Z.ai | `AI_MODEL` (if set) → `glm-4.5-flash` → `glm-4.7-flash` |
| Gemini | `GEMINI_MODEL` (if set) → `gemini-3.8-flash` → `gemini-3.7-flash` → `gemini-3.6-flash` → `gemini-3.5-flash` |
| Groq | `AI_MODEL` or `openai/gpt-oss-120b` |
| Cerebras | `AI_MODEL` or `gpt-oss-120b` |
| OpenAI-compatible / Ollama | `AI_MODEL` only |

---

## Using the app

1. Open `/` and choose **Build a roadmap** or **Switch careers**.
2. Fill in the form, or click **Try an example** to load a realistic sample.
3. Generate. The loading panel shows the provider and elapsed time; a career-transition analysis can take a few minutes
   on the free GLM tier.
4. The result is saved automatically to your library. Tick tasks off as you complete them — progress is persisted to
   your account.
5. Use **Download PDF**, **Markdown**, or **Copy plan** from the result header.
6. Open `/library` to see all saved plans with completion percentages, or `/account` for usage and plan status.

Signed-out visitors can browse the landing page, but generation requires sign-in. Each account receives three free
generations total, shared between both modes. When those are used, the API returns `PAYMENT_REQUIRED`; the upgrade panel
is intentionally a placeholder and cannot charge or upgrade an account.

### Account page

- Name, email, and join month
- Number of saved plans
- Free plans remaining and generations used
- Current plan (`free` or `pro`)
- Upgrade panel (placeholder checkout)
- Sign out (affects only the current browser)

---

## API reference

All API routes run on the Node.js runtime. Requests are same-origin from the app and authenticate with the Clerk
session cookie. There is no public API key or bearer-token flow.

Common behavior:

- JSON request bodies use `content-type: application/json`.
- Unauthenticated requests to account-scoped endpoints return `401` with `code: "UNAUTHORIZED"`.
- Plan IDs are MongoDB ObjectIds and are always queried together with the current user's id.
- Errors have the shape `{ "error": "human-readable message", "code": "MACHINE_CODE" }`.

### Endpoint summary

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/roadmap` | Yes | Generate and save a learning roadmap |
| `POST` | `/api/transition` | Yes | Generate and save a career-transition analysis |
| `GET` | `/api/plans` | Yes | List the current user's saved plans (latest 100) |
| `GET` | `/api/plans/:id` | Yes | Load one saved plan |
| `PATCH` | `/api/plans/:id` | Yes | Replace task progress |
| `DELETE` | `/api/plans/:id` | Yes | Delete a saved plan |
| `GET` | `/api/plans/:id/pdf` | Yes | Download the plan as a PDF |
| `GET` | `/api/me` | No | Current user, quota, and plan count (`user: null` when signed out) |
| `GET` | `/api/status` | No | Provider configuration status |

---

### `POST /api/roadmap`

Validates the form, reserves one generation, calls the configured provider, overwrites the model's time budget with
the learner's real values, saves the plan, and returns it.

Request:

```json
{
  "goal": "Become a hireable data analyst using Python and SQL",
  "level": "some basics",
  "hoursPerWeek": 8,
  "durationWeeks": 12,
  "background": "I work in retail operations and use spreadsheets daily.",
  "preferences": ["Hands-on projects", "Video courses"]
}
```

Validation:

| Field | Rules |
| --- | --- |
| `goal` | 3–200 characters |
| `level` | `absolute beginner`, `some basics`, `intermediate`, or `advanced` |
| `hoursPerWeek` | Integer, 1–60 |
| `durationWeeks` | Integer, 2–104 |
| `background` | String, max 1500 characters, defaults to `""` |
| `preferences` | Max 6 strings, each max 60 characters, defaults to `[]` |

Response `200`:

```json
{
  "item": {
    "id": "66f1c2...",
    "kind": "roadmap",
    "createdAt": "2026-11-21T10:15:00.000Z",
    "title": "Data Analyst in 12 Weeks",
    "subtitle": "From spreadsheets to SQL, Python, and a portfolio that proves it.",
    "input": { "...": "the validated input" },
    "roadmap": { "...": "the validated roadmap object" },
    "progress": {}
  },
  "model": "glm-4.5-flash",
  "quota": {
    "used": 1,
    "limit": 3,
    "remaining": 2,
    "unlimited": false
  }
}
```

---

### `POST /api/transition`

Request:

```json
{
  "currentRole": "High-school maths teacher",
  "yearsExperience": 6,
  "currentSkills": "Lesson planning, explaining complex ideas, Excel, basic Python, public speaking",
  "targetRole": "Data analyst",
  "targetIndustry": "EdTech or public sector",
  "hoursPerWeek": 10,
  "timelineMonths": 9,
  "constraints": "Still teaching full time; evenings and school holidays only."
}
```

Validation:

| Field | Rules |
| --- | --- |
| `currentRole` | 2–160 characters |
| `yearsExperience` | Number, 0–50 |
| `currentSkills` | 3–2500 characters |
| `targetRole` | 2–160 characters |
| `targetIndustry` | String, max 160 characters, defaults to `""` |
| `hoursPerWeek` | Integer, 1–60 |
| `timelineMonths` | Integer, 1–60 |
| `constraints` | String, max 1200 characters, defaults to `""` |

Response `200` has the same envelope as `/api/roadmap`. The saved item has `kind: "transition"`, the full
`transition` analysis, and the embedded `roadmap`. `title` is the analysis headline and `subtitle` is its summary.

---

### `GET /api/plans`

Returns summaries sorted newest first, limited to 100. Transition analysis data is excluded from the projection.

```json
{
  "items": [
    {
      "id": "66f1c2...",
      "kind": "roadmap",
      "title": "Data Analyst in 12 Weeks",
      "subtitle": "From spreadsheets to SQL, Python, and a portfolio that proves it.",
      "targetRole": "Data analyst",
      "totalWeeks": 12,
      "createdAt": "2026-11-21T10:15:00.000Z",
      "progress": { "p1:0": true },
      "taskCount": 18,
      "completedTasks": 1
    }
  ]
}
```

---

### `GET /api/plans/:id`

Returns `{ "item": { ... } }` with the full `SavedItem`, or `404` with `code: "NOT_FOUND"`. Invalid ObjectIds and
plans owned by another user are reported as `404`, not `403`.

---

### `PATCH /api/plans/:id`

Replaces the progress map for the plan.

```json
{
  "progress": {
    "p1:0": true,
    "p1:1": true,
    "p2:0": false
  }
}
```

Returns `{ "ok": true }`. Invalid ids or ownership mismatches return `404`.

---

### `DELETE /api/plans/:id`

Deletes the plan if it belongs to the current user. Returns `{ "ok": true }` or `404`.

---

### `GET /api/plans/:id/pdf`

Renders an A4 PDF with `pdf-lib` and returns it as `application/pdf` with a slugged filename and
`cache-control: private, no-store`. Uses the same ownership check as the JSON endpoints. Route timeout is 60 seconds.

---

### `GET /api/me`

Always returns `200`. When signed out:

```json
{ "user": null }
```

When signed in:

```json
{
  "user": {
    "id": "66f1...",
    "email": "you@example.com",
    "name": "Your Name",
    "picture": "https://...",
    "plan": "free",
    "usedGenerations": 1,
    "createdAt": "2026-11-01T09:00:00.000Z"
  },
  "roadmapCount": 1,
  "quota": {
    "used": 1,
    "limit": 3,
    "remaining": 2,
    "unlimited": false
  }
}
```

---

### `GET /api/status`

Publicly reports the selected provider without exposing secrets:

```json
{
  "configured": true,
  "provider": "zai",
  "model": "glm-4.5-flash",
  "label": "Z.ai GLM"
}
```

`configured` is `false` when the selected provider has no usable key (or, for OpenAI-compatible endpoints, no base URL
or model). The UI uses this to show a configuration warning and disable generation.

---

### Error codes

| HTTP | `code` | Meaning |
| --- | --- | --- |
| `400` | `BAD_REQUEST` | Invalid JSON or failed input validation |
| `401` | `UNAUTHORIZED` | No Clerk session / no matching account |
| `402` | `PAYMENT_REQUIRED` | All three free generations used |
| `404` | `NOT_FOUND` | Plan does not exist or is not owned by this user |
| `429` | `RATE_LIMIT` | App rate limit (6/min per IP per endpoint) or provider rate limit |
| `500` | `NO_API_KEY` | Missing or rejected provider credentials |
| `500` | `PDF_ERROR` | PDF rendering failed |
| `500` | `UNKNOWN` | Unexpected server error (check server logs) |
| `502` | `BAD_OUTPUT` | Model could not produce schema-valid output |
| `502` | `MODEL_UNAVAILABLE` | Configured model does not exist at the provider |
| `503` | `DATABASE_ERROR` | MongoDB is not configured |
| `504` | `MODEL_UNAVAILABLE` | Provider timed out or stayed busy past the budget |

The roadmap and transition routes also use `DATABASE_ERROR` (503) when `MONGODB_URI` is missing, before any work
starts. The UI surfaces the message and, for missing providers, shows setup instructions.

---

## Data model

MongoDB collections are created lazily, along with their indexes.

### `users`

```ts
{
  _id: ObjectId;
  clerkId: string;          // Clerk user id; absent on pre-Clerk records until linked
  email: string;            // lowercased
  name: string;
  picture: string;
  plan: "free" | "pro";
  usedGenerations: number;
  createdAt: Date;
}
```

Indexes:

- `{ clerkId: 1 }` — unique, sparse (legacy accounts may not have a `clerkId` yet)
- `{ email: 1 }` — for legacy account linking
- The obsolete unique `googleId_1` index is dropped automatically if it exists

### `plans`

```ts
{
  _id: ObjectId;
  userId: ObjectId;         // Mongo user _id, not Clerk id
  kind: "roadmap" | "transition";
  title: string;
  subtitle: string;
  input: RoadmapInput | TransitionInput;
  roadmap: Roadmap;
  transition?: TransitionResult;
  progress: Record<string, boolean>;
  createdAt: Date;
  updatedAt: Date;
}
```

Index: `{ userId: 1, createdAt: -1 }`.

Progress keys use the form `${phase.id}:${taskIndex}`, e.g. `p1:0`. The count of truthy values is the completed-task
count shown in the library.

The full nested shapes (`Roadmap`, `TransitionResult`) are defined in `lib/schemas.ts`.

---

## Authentication and accounts

Clerk owns sign-in, sign-up, sessions, and credentials. MongoDB stores only the application user record and a
`clerkId` reference.

- `proxy.ts` runs `clerkMiddleware()` for pages and `/api` routes. It attaches Clerk auth context; each page and route
  then enforces its own access rules.
- `getSessionUser()` in `lib/auth.ts` reads the Clerk session, finds the Mongo user by `clerkId`, and lazily provisions
  a record on first sign-in.
- **Legacy account linking:** accounts created before the Clerk migration have no `clerkId`. On first Clerk sign-in, the
  app claims the record with the same email, preserving its plans and usage. After linking, the account is tied to the
  Clerk id.
- Concurrency is handled: if two first requests race to provision the same Clerk user, the loser re-reads the existing
  record.
- `/account` is server-protected and redirects to `/sign-in?redirect_url=/account`.
- Sign-out uses Clerk's `SignOutButton` and redirects to `/`.

Clerk's own dashboard controls which social providers and verification methods are enabled; there is no custom OAuth
code in this repository. The Google OAuth routes and `AUTH_SECRET` from the previous implementation have been removed.

---

## Generation pipeline

1. **Configuration check** — the route returns `503` if MongoDB is not configured.
2. **Authentication** — `getSessionUser()` resolves the Clerk session to a Mongo user; otherwise `401`.
3. **Rate limit** — 6 requests per minute per IP, keyed per endpoint (`roadmap:<ip>`, `transition:<ip>`).
4. **Input validation** — Zod rejects malformed payloads before any AI call.
5. **Quota reservation** — atomically increments `usedGenerations` for free users, unless the plan is `pro` or the
   limit is reached. A rejection returns `402`.
6. **Prompt construction** — `lib/prompts.ts` combines a durable system prompt with the learner's brief and explicit
   delivery requirements (phase count, hour budget, milestones, resources, and so on).
7. **Generation** — `generateStructured()`:
   - tries the configured model list in order
   - allows two attempts per model (initial + schema-repair)
   - maps auth errors to `NO_API_KEY`, rate limits to `429`, missing models to `MODEL_UNAVAILABLE`, and invalid output
     to `BAD_OUTPUT`
   - enforces a 280-second generation budget and a 300-second watchdog
8. **Post-processing** — trim oversized arrays; overwrite `weeklyHours` and `totalWeeks` for roadmaps.
9. **Persistence** — `createPlan()` saves the validated result.
10. **Response** — returns the saved item, the model used, and updated quota.
11. **Failure cleanup** — if any step fails after reservation, the free slot is released.

For transitions, the roadmap is generated as part of the same JSON object (`transition.roadmap`) so the analysis and
plan are consistent.

---

## Quotas, limits, and performance

| Limit | Value |
| --- | --- |
| Free generations per account | 3 total, shared by both modes |
| Pro generations | Unlimited when `plan: "pro"` (billing not connected) |
| App rate limit | 6 requests/minute per IP, per generation endpoint |
| Generation budget | 280 seconds across model attempts |
| Watchdog | 300 seconds |
| Route `maxDuration` | 300 seconds (roadmap, transition); 60 seconds (PDF) |
| Library listing | Latest 100 plans |
| Roadmap input | Goal ≤ 200 chars; 1–60 h/week; 2–104 weeks; background ≤ 1500 chars |
| Transition input | Skills ≤ 2500 chars; 1–60 h/week; 1–60 months; constraints ≤ 1200 chars |
| Output phases | 3–6 phases in the schema; prompts ask for 3–5 depending on duration |
| PDF | A4 pages, standard Helvetica fonts, WinAnsi-safe characters only |

Expected latency depends almost entirely on the provider:

- **Groq / Cerebras:** often seconds per plan
- **Gemini:** tens of seconds to a couple of minutes
- **Z.ai GLM Flash free tier:** roughly 1–2 minutes for a roadmap, 3–4 minutes for a transition
- **Local Ollama:** hardware-dependent, no external quota

The in-memory rate limiter resets when the process restarts and is per server instance. It is a guardrail, not a
distributed quota system.

---

## Scripts and checks

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server on port 3000 (Webpack; avoids Turbopack's Windows `EPERM` issue) |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npx tsc --noEmit` | Type-check without emitting files |

There is no test suite, lint script, or CI configuration in this repository. Before shipping changes, at minimum run
`npx tsc --noEmit` and `npm run build`, then smoke-test the affected routes.

### Local Pro testing

Billing is not implemented, so the only way to test unlimited generations is to set the user's plan directly in
MongoDB:

```js
db.users.updateOne({ email: "you@example.com" }, { $set: { plan: "pro" } })
```

Set it back to `"free"` to test trial limits again.

---

## Deployment

Pathforge is a standard Next.js Node.js application.

1. Provision MongoDB (Atlas or self-hosted) and allow the host's egress IPs.
2. Create a Clerk production instance and set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` / `CLERK_SECRET_KEY` to the live
   keys.
3. Set `MONGODB_URI`, `MONGODB_DB` (optional), and the provider variables for the production environment.
4. Add the deployed domain to Clerk's allowed origins and configure the sign-in/sign-up routes.
5. Build and start:

```bash
npm install
npm run build
npm run start
```

Platform notes:

- The generation routes require a Node.js runtime and up to 300 seconds of function time. Confirm your host's plan
  allows that; shorter platform limits will cut off slow free-tier generations.
- A local Ollama endpoint is not reachable from most serverless platforms. Use a hosted provider there, or deploy to a
  persistent server that can reach your model host.
- The in-memory rate limiter and Mongo connection cache are per instance. On horizontally scaled deployments, rate
  limiting is best-effort, and the connection pool stays capped at 10 per instance.
- MongoDB and Clerk are required at runtime. The app renders configuration warnings rather than silently failing when
  a provider is missing, but accounts and generation need valid credentials.
- `.env`, `.env.local`, and other local env files are gitignored. Never commit real secrets. Use `.env.example` as the
  template.

---

## Troubleshooting

### "No AI provider configured" or generation is disabled

The selected provider has no usable key. Add the matching key to `.env.local`, or set `AI_PROVIDER` explicitly. Check
`/api/status` — `configured` should be `true`.

### `401 UNAUTHORIZED`

- You are signed out. Sign in at `/sign-in`.
- Clerk keys are missing or belong to a different instance. Restart after changing them.
- The Clerk user has no email address, so the app cannot provision a MongoDB record.

### `402 PAYMENT_REQUIRED`

The account has used all three free generations. Existing plans remain readable and downloadable. Billing is not
implemented; use the local Pro testing note above if you need unlimited generations in development.

### `429 RATE_LIMIT`

Two possible sources:

- **App limiter:** more than 6 generation requests per minute from the same IP and endpoint. Wait for the
  `Retry-After` window.
- **Provider limiter:** the AI provider is out of quota or throttling the key. Wait, switch providers, or use a local
  model. Z.ai's free tier handles roughly one request at a time.

### `500 UNKNOWN` or a failed generation

Check the dev-server terminal for the logged stack trace. Common causes are MongoDB connectivity, an unexpected
provider response, or a coding error after the model returns. The free quota slot is released when generation fails.

### `502 BAD_OUTPUT`

The model returned output that could not be parsed or validated even after a repair attempt. Retry, reduce the input
size, or switch to a stronger/faster model. `MODEL_UNAVAILABLE` means the configured model id does not exist at the
provider; set `AI_MODEL` (or `GEMINI_MODEL`) to a model the key can access.

### `504` / "provider is busy or slow"

The 280-second generation budget or 300-second watchdog expired. This is most common on the free GLM Flash tier.
Retry, shorten the plan, or use Groq/Cerebras/Gemini.

### MongoDB connection errors

- Confirm `MONGODB_URI` starts with `mongodb://` or `mongodb+srv://`.
- Add your IP to Atlas **Network Access**.
- Check the database user's password and permissions.
- On serverless, verify the platform can reach Atlas (no private-only cluster without peering).

### Clerk redirects or sign-in loops

- Check `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` belong to the same Clerk application and instance.
- Add the exact origin (scheme + host + port) to Clerk's allowed origins.
- Confirm the production instance has the sign-in methods you expect.
- `/login` only redirects to `/sign-in`; it does not perform authentication.

### PDF download fails

The PDF route returns `PDF_ERROR` if `pdf-lib` cannot render the saved plan. Regenerate the plan and try again. The
renderer intentionally strips characters outside WinAnsi (emoji and some non-Latin scripts), so exported text may be
simplified.

### Windows: `EPERM ... rename '.next/dev/server/...'`

This is a known Next.js 16 Turbopack issue on Windows. This project runs dev with Webpack to avoid it. If it still
appears:

1. Stop every running Next.js process for this project.
2. Delete `.next`.
3. Start a single `npm run dev`.
4. If the problem persists, exclude the project's `.next` folder from real-time antivirus scanning.

### Build works but the app fails at runtime

`next build` can complete without making database connections because MongoDB is connected lazily. Runtime routes still
need `MONGODB_URI`, Clerk keys, and a provider key. Check `/api/status` and the server logs.

---

## Security and privacy

- **Secrets stay server-side.** Only the Clerk publishable key is exposed to the browser. `CLERK_SECRET_KEY`,
  `MONGODB_URI`, and all provider keys are read only by server code and must never be committed.
- **Per-user isolation.** Every plan query includes `userId`; a plan belonging to another account is reported as
  `404`. MongoDB ObjectIds are validated before use.
- **Session handling is delegated to Clerk.** The app does not store passwords or session tokens itself.
- **AI inputs.** The form fields you submit (goal, background, skills, constraints, and so on) are sent to the selected
  AI provider. Do not include confidential employer information, credentials, or personal data you would not share
  with that provider. Account email, name, and Clerk identifiers are not sent to the model.
- **Rate limiting is best-effort** and in-memory. It is not a substitute for a WAF or a distributed quota service.
- **No payment data is collected.** The upgrade flow is a placeholder and cannot charge anyone.

---

## Known limitations

- **AI can be wrong.** Resources, URLs, and hiring timelines are generated and may be inaccurate. URLs are rendered
  only when they start with `http://` or `https://`, and the prompt asks for an empty string when unsure, but you
  should verify every resource before paying for it.
- **Feasibility scores are model judgement**, not a hiring forecast or a guarantee.
- **Plans are only as good as the input.** The skills list drives the entire transfer audit; an incomplete list
  produces an incomplete analysis.
- **Model output is capped** at 3–6 phases and one generation is capped at 280 seconds, so very large scopes are
  compressed.
- **Gemini rejects `minItems`/`maxItems`** in response JSON Schemas. Array limits are carried in descriptions and
  enforced afterwards: over-long arrays are trimmed, short ones trigger the repair pass.
- **Billing is not connected.** The Pro plan exists in the data model and UI but cannot be purchased or activated from
  the app.
- **No plan editing.** You can track progress and delete plans, but not edit generated content or regenerate a single
  phase.
- **Library is capped at 100 plans** in the list view.
- **No automated tests or CI.** Verification is manual plus type-check and build.
- **The app is English-only** and the PDF uses standard fonts, so some Unicode text is dropped on export.

---

## License

No license file is included in this repository. Add one before distributing or accepting contributions.
