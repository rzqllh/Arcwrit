# Rangkai

> **Ubah ide acak jadi Build Pack yang siap dikerjakan.**

Rangkai transforms a rough, incomplete software idea into an editable, coding-agent-ready **Build Pack** through a one-question-at-a-time adaptive interview. Instead of generating a static document, it maintains a live structured blueprint that detects unresolved decisions and contradictions, then produces implementation artifacts tailored for [Codex](https://openai.com/codex), [Gemini CLI / Antigravity](https://deepmind.google), or [Claude Code](https://claude.ai/code).

---

## What Rangkai Does

1. **Adaptive interview** — asks exactly one question at a time, each tied to a named gap in the blueprint.
2. **Live editable blueprint** — a versioned Product → Module → Feature → Subfeature hierarchy with `confirmed`, `assumed`, and `unresolved` decision states.
3. **Build Pack generation** — structured Markdown + ZIP export with adapter files for Codex, Gemini CLI, and Claude Code.
4. **Impact proposals** — Pro users can request AI-generated structured diffs when editing the blueprint.
5. **Hosted + BYOK** — owner-hosted Gemini usage for Basic/Pro accounts; user-supplied Gemini API keys encrypted at rest (AES-256-GCM).

---

## Plans

| | Basic | Pro |
|---|---|---|
| **Price** | Free | Rp 149.000 / 30 days · Rp 399.000 / 90 days |
| **Hosted Build Packs** | 5 (lifetime) | 30 per entitlement month |
| **BYOK** | Unlimited Basic workflow | Unlimited Basic + Pro workflow |
| **Saved projects** | 3 active | Unlimited (fair-use) |
| **Planning depth** | Standard | Quick, Standard, Deep Grill |
| **Engineering style** | Balanced | Lean, Balanced, Rigorous |
| **Version history** | Latest state only | Full history + compare + restore |

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, Vite 6, TailwindCSS 4 |
| **Routing** | React Router v7 |
| **Blueprint graph** | React Flow (xyflow) |
| **Server / API** | Hono on Cloudflare Workers |
| **Database & Auth** | Supabase (PostgreSQL + RLS, Google OAuth, magic link) |
| **AI provider** | Google Gemini (`@google/generative-ai`) |
| **Payments** | Midtrans Snap |
| **Encryption** | AES-256-GCM (server-side, BYOK keys never logged) |
| **Unit tests** | Vitest + Testing Library |
| **E2E tests** | Playwright |
| **Package manager** | pnpm (workspaces) |
| **Deployment** | Cloudflare Workers + Pages |

---

## Monorepo Structure

```
rangkai/
├── apps/
│   └── web/                   # Main app (React + Hono + Cloudflare Workers)
│       ├── src/               # React client
│       │   ├── components/    # UI components (builder, blueprint, billing …)
│       │   ├── pages/         # Route pages
│       │   └── lib/           # Client-side state, supabase client
│       └── server/            # Hono API routes + stores
│           ├── ai/            # Gemini provider, encryption, prompt pipeline
│           ├── app.ts         # API router
│           └── auth.ts        # Auth middleware, environment interface
├── packages/
│   ├── shared/                # Canonical types, schemas, build-pack logic, adapters
│   └── design-tokens/        # CSS variables + motion tokens
├── supabase/
│   └── migrations/            # PostgreSQL RLS migrations (0001–0004)
├── docs/
│   ├── MASTER_SPEC.md         # Source of truth — product + technical architecture
│   ├── DESIGN.md              # Visual design system contract
│   └── DEPLOYMENT.md          # Runbook: Cloudflare + Supabase + Midtrans
├── .env.example               # Environment variable template (commit this)
└── pnpm-workspace.yaml
```

---

## Local Setup

### Prerequisites

- Node.js ≥ 20
- pnpm ≥ 9 (`npm install -g pnpm`)
- A [Supabase](https://supabase.com) project
- A [Google Gemini API key](https://aistudio.google.com/app/apikey)

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Then fill in `.env.local` with your real credentials (see variable reference below).

### 3. Run the development server

```bash
pnpm dev
```

The Vite dev server and Cloudflare Workers runtime start concurrently. Open [http://localhost:5173](http://localhost:5173).

---

## Environment Variables

All variables are documented in [`.env.example`](.env.example). Never commit real secrets.

| Variable | Used by | Description |
|---|---|---|
| `VITE_SUPABASE_URL` | Client | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Client | Supabase anonymous key |
| `SUPABASE_URL` | Server | Supabase project URL (Workers binding) |
| `SUPABASE_ANON_KEY` | Server | Supabase anonymous key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server | Service role key (admin operations only) |
| `GEMINI_API_KEY` | Server | Owner-hosted Gemini API key |
| `BYOK_ENCRYPTION_SECRET` | Server | AES-256-GCM master secret — generate with `openssl rand -hex 32` |
| `MIDTRANS_IS_PRODUCTION` | Server | `false` for sandbox, `true` for production |
| `MIDTRANS_SERVER_KEY` | Server | Midtrans server key |
| `MIDTRANS_CLIENT_KEY` | Server | Midtrans client key |

---

## Scripts

Run from the monorepo root:

```bash
pnpm dev          # Start all dev servers
pnpm build        # Production build (all packages)
pnpm test         # Unit + integration tests (Vitest)
pnpm lint         # ESLint across all packages
pnpm typecheck    # TypeScript type check across all packages
```

Run from `apps/web` for E2E:

```bash
pnpm test:e2e     # Playwright E2E tests
```

---

## Database Migrations

Supabase RLS migrations live in `supabase/migrations/`. Apply in order:

```bash
supabase db push          # Push to linked project
# or
supabase migration up     # Apply locally
```

See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for the full production runbook including Cloudflare Workers deployment, Midtrans webhook verification, and rollback procedures.

---

## Architecture Notes

- **Canonical state**: `@rangkai/shared` owns all types, Zod schemas, build-pack compiler, and export adapters. Generated Markdown/ZIP/adapter files are derived artifacts and are not tracked in version control.
- **API boundary**: Hono runs as a Cloudflare Workers handler. All environment secrets are accessed via `c.env` (Workers bindings) — never from `process.env` in production.
- **Auth**: JWT from Supabase is verified server-side on every API request. BYOK keys are encrypted before storage and decrypted in-memory only during a generation request.
- **Idempotency**: Build Pack generation, payment webhooks, and entitlement grants are idempotent by design.

---

## License

Private — all rights reserved.
