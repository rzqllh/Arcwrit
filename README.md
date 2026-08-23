# Rangkai

> **Ubah ide mentah jadi Build Pack yang siap dikerjakan.**

Rangkai turns a rough software idea into an editable, coding-agent-ready **Build Pack** through an adaptive, one-question-at-a-time planning flow.

Instead of generating a disposable wall of text, Rangkai maintains a structured blueprint of your product, tracks what is **confirmed**, **assumed**, and **unresolved**, then compiles that state into deterministic artifacts for coding agents such as **Codex**, **Gemini CLI / Antigravity**, and **Claude Code**.

---

## Why Rangkai

AI coding tools are good at implementing instructions. They are much less reliable when the instructions themselves are vague, contradictory, or incomplete.

Rangkai sits before the coding agent:

```text
Rough idea
   ↓
Adaptive planning
   ↓
Structured Blueprint
   ↓
Readiness + decision provenance
   ↓
Canonical Build Pack
   ↓
AGENTS.md / GEMINI.md / CLAUDE.md / Markdown / ZIP
```

The goal is simple: **reduce ambiguity before code is written**.

---

## Core Product

### Adaptive planning

Rangkai asks **one question at a time**, based on the highest-value gap still missing from the blueprint.

The planning state distinguishes:

- `confirmed` — explicitly decided by the user
- `assumed` — temporarily inferred by AI
- `unresolved` — still requires a decision

Assumptions never silently become confirmed facts.

### Live Blueprint

The canonical product structure follows:

```text
Product
└── Module
    └── Feature
        └── Subfeature
```

The builder keeps this structure live while planning progresses.

The visual graph is a projection of canonical state, not a second source of truth.

### Readiness

Rangkai evaluates whether the idea is sufficiently specified before allowing the workflow to advance.

Readiness is based on structured planning state rather than a cosmetic progress bar.

### Build Pack

A completed planning state is compiled into a canonical Build Pack containing implementation-oriented product and engineering context.

Exports are derived from the same canonical Build Pack, so agent-specific files do not drift into separate product truths.

### Agent exports

Launch adapters include:

| Target | Generated artifact |
| --- | --- |
| Codex | `AGENTS.md` |
| Gemini CLI / Antigravity | `GEMINI.md` |
| Claude Code | `CLAUDE.md` |
| Generic | Markdown |
| Portable bundle | ZIP |

### Versioning and Pro workflow

Rangkai includes revision history, structural diffing, restore flows, and impact-aware change proposals.

AI may propose a structured change, but propagation into confirmed state requires explicit approval.

### Hosted AI + Gemini BYOK

Rangkai supports:

- hosted Gemini usage
- user-provided Gemini API keys
- encrypted BYOK storage using AES-256-GCM
- hosted usage accounting
- concurrency protection and provider error handling

Stored BYOK credentials are never returned to the browser in plaintext.

---

## Plans

| | Basic | Pro |
| --- | --- | --- |
| Price | Free | Rp149k / 30 days or Rp399k / 90 days |
| Active projects | Up to 3 | Expanded |
| Hosted Build Packs | 5 lifetime | 30 per 30-day entitlement slice |
| Hosted refinements | Up to 5 per hosted Build Pack | Included per entitlement policy |
| Gemini BYOK | Yes | Yes |
| Version history / advanced workflow | Limited | Yes |

Billing integration uses Midtrans and supports manual renewal rather than recurring subscription billing.

> Commercial limits and entitlements are enforced server-side. The client is never trusted as the source of truth for price, quota, or payment state.

---

## Tech Stack

### Frontend

- React
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui patterns
- Motion
- React Flow / `@xyflow/react`
- Dagre

### Backend

- Hono
- Cloudflare Workers
- Supabase PostgreSQL
- Supabase Auth
- Row-Level Security

### AI

- Gemini provider abstraction
- structured output validated with Zod
- hosted Gemini
- Gemini BYOK

### Billing

- Midtrans Snap
- verified webhook signatures
- idempotent entitlement activation

### Quality

- Vitest
- Testing Library
- Playwright
- ESLint
- TypeScript
- pnpm workspaces

---

## Monorepo Structure

```text
rangkai/
├── apps/
│   └── web/
│       ├── server/          # Hono / Cloudflare Worker API
│       ├── src/             # React application
│       └── e2e/             # Playwright suites
├── packages/
│   ├── shared/              # Zod schemas, domain rules, compilers, renderers
│   └── design-tokens/       # Shared visual and motion tokens
├── supabase/
│   ├── config.toml
│   └── migrations/
├── docs/
│   ├── MASTER_SPEC.md       # Canonical product + architecture specification
│   ├── DEPLOYMENT.md
│   └── PROGRESS.md
├── PRODUCT.md
├── DESIGN.md
├── pnpm-workspace.yaml
└── package.json
```

---

## Canonical Architecture

Rangkai deliberately avoids treating generated Markdown as application state.

```text
User decisions
      ↓
Planning Session
      ↓
Canonical Blueprint
      ↓
Validated Build Pack
      ↓
Deterministic renderers
      ↓
Agent-specific artifacts
```

Important invariants:

- canonical structured state is the source of truth
- AI output is schema validated before use
- visual graph coordinates are derived UI state
- canonical IDs remain stable through compatible revisions
- exports never mutate canonical state
- tenant ownership is enforced through auth + RLS
- hosted quota accounting is server-controlled and idempotent

---

## Database

The production schema is managed through ordered Supabase migrations.

Current domains include:

- `profiles`
- `projects`
- `planning_sessions`
- `answers`
- `project_revisions`
- `usage_ledger`
- `ai_credentials`
- `payments`
- `entitlements`

Migrations also define the relevant RLS policies, ownership rules, triggers, and entitlement constraints.

---

## Local Development

### Requirements

- Node.js 20+
- pnpm
- Git
- Docker Desktop if running Supabase locally

### Install

```bash
pnpm install
```

### Environment

Copy the templates and provide local values:

```bash
cp .env.example .env.local
cp apps/web/.dev.vars.example apps/web/.dev.vars
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
Copy-Item apps/web/.dev.vars.example apps/web/.dev.vars
```

Never commit real credentials.

### Supabase

For a local Supabase stack:

```bash
pnpm dlx supabase@latest start
pnpm dlx supabase@latest db reset
```

For a hosted development project:

```bash
pnpm dlx supabase@latest login
pnpm dlx supabase@latest link --project-ref <PROJECT_REF>
pnpm dlx supabase@latest migration list
```

Apply migrations only after confirming the linked project:

```bash
pnpm dlx supabase@latest db push
```

### Run

```bash
pnpm --filter @rangkai/web dev
```

---

## Environment Variables

See `.env.example` for the canonical list.

The main separation is:

### Browser build-time

```text
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
```

### Worker runtime

```text
SUPABASE_URL
SUPABASE_ANON_KEY
GEMINI_API_KEY
BYOK_ENCRYPTION_SECRET
MIDTRANS_SERVER_KEY
MIDTRANS_CLIENT_KEY
MIDTRANS_IS_PRODUCTION
```

The Supabase service-role key must never be shipped to the browser.

---

## Verification

Run the complete local verification pipeline:

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm --filter @rangkai/web test:e2e
```

The repository also includes golden launch evaluations across representative project subtypes and failure-state tests for AI provider errors, quota exhaustion, BYOK validation, concurrency, payment replay, and expired entitlements.

---

## Deployment

Rangkai is designed for:

- **Cloudflare Workers** — application runtime
- **Supabase** — PostgreSQL, Auth, RLS
- **Gemini** — hosted planning provider
- **Midtrans** — Pro checkout and payment notifications

The repository-specific deployment runbook is available in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

Typical Worker deployment:

```bash
pnpm install --frozen-lockfile
pnpm build
cd apps/web
pnpm dlx wrangler@latest deploy
```

Production secrets should be configured through Wrangler rather than committed files.

---

## Product Principles

Rangkai is built around a few intentionally boring rules that prevent exciting disasters:

1. **Ask before assuming.**
2. **Keep one canonical product truth.**
3. **Make uncertainty explicit.**
4. **Let AI propose; let users approve.**
5. **Compile artifacts deterministically.**
6. **Enforce commercial and security rules on the server.**
7. **A free workflow should still produce something genuinely useful.**

---

## MVP Non-Goals

The current MVP intentionally does not target:

- native desktop/mobile apps
- realtime multi-user editing
- generic existing-repository audit/refactor mode
- OpenAI / Anthropic / OpenRouter BYOK
- arbitrary URL crawling
- PDF, DOCX, Figma, or repository imports
- recurring subscription billing
- Cursor-specific export adapter

Keeping the boundary explicit is cheaper than pretending every checkbox belongs in v1.

---

## Documentation

| Document | Purpose |
| --- | --- |
| [`docs/MASTER_SPEC.md`](docs/MASTER_SPEC.md) | Canonical product and architecture specification |
| [`PRODUCT.md`](PRODUCT.md) | Durable product operating context |
| [`DESIGN.md`](DESIGN.md) | Visual system and design contract |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | Production deployment and operations |
| [`docs/PROGRESS.md`](docs/PROGRESS.md) | Current implementation checkpoint |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Contribution workflow |
| [`SECURITY.md`](SECURITY.md) | Vulnerability reporting and security boundaries |

---

## Contributing

Rangkai uses repository-first development. Please read [`CONTRIBUTING.md`](CONTRIBUTING.md) before opening a pull request.

The shortest version: preserve canonical state, add tests for behavior, and do not make generated artifacts into new sources of truth.

---

## Security

Please do not disclose vulnerabilities in public issues.

See [`SECURITY.md`](SECURITY.md) for reporting guidance and the security model.

---

## Status

The core MVP implementation covers planning, blueprinting, Build Pack compilation, agent exports, hosted usage/BYOK controls, Pro billing workflows, revision history, and deployment hardening.

Provider credentials and production dashboard configuration are environment-specific and are intentionally kept outside the repository.
