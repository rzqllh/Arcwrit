# Rangkai

> **Ubah ide mentah jadi Build Pack yang siap dikerjakan.**
> *Turn rough software ideas into structured blueprints and coding-agent-ready Build Packs.*

[![TypeScript](https://img.shields.io/badge/TypeScript-5.5+-3178C6?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Hono](https://img.shields.io/badge/Hono-4.13-E36002?style=flat&logo=hono&logoColor=white)](https://hono.dev/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare_Workers-Ready-F38020?style=flat&logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres_%2B_Auth-3ECF8E?style=flat&logo=supabase&logoColor=white)](https://supabase.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=flat&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Tests](https://img.shields.io/badge/Tests-276%20Passing-brightgreen?style=flat&logo=vitest&logoColor=white)](https://vitest.dev/)

---

## Why Rangkai?

AI coding tools (**Codex**, **Gemini CLI / Antigravity**, **Claude Code**, **Cursor**) excel at writing code when instructions are clear, unambiguous, and structurally sound. However, when fed rough, contradictory, or incomplete prompts, coding agents hallucinate architecture, introduce scope creep, and waste engineering cycles.

**Rangkai sits directly before the coding agent:**

```text
       ┌───────────────────────────────┐
       │   Rough, Unstructured Idea    │
       └──────────────┬────────────────┘
                      │
                      ▼
       ┌───────────────────────────────┐
       │   Adaptive Interview Engine   │  ◄── One question at a time
       └──────────────┬────────────────┘
                      │
                      ▼
       ┌───────────────────────────────┐
       │     Structured Blueprint      │  ◄── Product → Module → Feature → Subfeature
       └──────────────┬────────────────┘
                      │
                      ▼
       ┌───────────────────────────────┐
       │  Decision Provenance Tracking │  ◄── Confirmed vs. Assumed vs. Unresolved
       └──────────────┬────────────────┘
                      │
                      ▼
       ┌───────────────────────────────┐
       │     Canonical Build Pack      │  ◄── Verified single source of truth
       └──────────────┬────────────────┘
                      │
       ┌──────────────┴──────────────────────────────┐
       ▼                                             ▼
┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│  AGENTS.md   │ │  GEMINI.md   │ │  CLAUDE.md   │ │ Markdown PRD │ │  ZIP Bundle  │
│   (Codex)    │ │ (Antigravity)│ │(Claude Code) │ │  (Universal) │ │ (Full Pack)  │
└──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘
```

The mission: **eliminate ambiguity before the first line of code is written.**

---

## Key Features

### 1. Adaptive Planning Engine
- **One Question at a Time**: Asks high-leverage questions targeting the biggest architectural gaps in your idea.
- **Strict Provenance States**:
  - `confirmed` — explicitly decided by the user.
  - `assumed` — inferred default proposal by AI.
  - `unresolved` — flagged item requiring explicit user resolution.
- **Assumptions Never Silently Graduate**: Assumed decisions remain explicitly tagged until you confirm them.

### 2. Live Graph Blueprint
- **Canonical Tree Hierarchy**:
  ```text
  Product Root
  └── Module (e.g. Authentication, Core Engine, Billing)
      └── Feature (e.g. Passwordless Magic Link, Session Store)
          └── Subfeature (e.g. Token Rotation, Cookie Policy)
  ```
- **Visual Graph & Outline**: Synchronized React Flow visual canvas and accessible hierarchical tree view.
- **Derived UI State**: Canvas layout coordinates are projections of canonical state, never a competing source of truth.

### 3. Five-Axis Architectural Baselines
Every compiled Build Pack covers 5 core architectural dimensions:
1. **Scope Boundary**: Explicit MVP scope vs. out-of-scope backlog.
2. **Runtime Architecture**: Execution model (Client SPA + Cloudflare Worker API).
3. **Data Persistence**: Local-first or PostgreSQL database contracts.
4. **Integration Boundary**: Third-party APIs, webhooks, and boundary isolation.
5. **Quality Standards**: Schema validation, strict typecheck, and unit test suites.

### 4. Deterministic Coding Agent Adapters
Export your validated Build Pack into target-specific agent instructions:

| Agent / Target | Export Format | Target Use Case |
| :--- | :--- | :--- |
| **Codex** | `AGENTS.md` | Codex multi-agent execution context |
| **Gemini CLI / Antigravity** | `GEMINI.md` | Antigravity AI pair programming instructions |
| **Claude Code** | `CLAUDE.md` | Claude Code CLI project workspace context |
| **Universal Markdown** | `PRD.md` / `SPEC.md` | Human review, Notion, GitHub Discussions |
| **Portable ZIP Archive** | `.zip` bundle | Complete bundle including schema, diagrams, and adapters |

### 5. Hosted Gemini & Gemini BYOK (Bring Your Own Key)
- **Hosted Gemini Access**: Generous free tier quotas for immediate onboarding.
- **Encrypted BYOK**: Bring your own Google Gemini API key. User keys are encrypted server-side using **AES-256-GCM** and are never returned to the browser in plaintext.
- **Server-Side Quota & Concurrency Guards**: Idempotent usage ledger with reservation/commit cycles.

### 6. Indonesian Payment Gateway (Midtrans Snap)
- **Midtrans Snap Integration**: Seamless checkout supporting QRIS, GoPay, BCA/Mandiri/BNI/BRI Virtual Accounts, and Credit Cards.
- **Cryptographic Webhook Verification**: SHA-512 signature verification ensuring tamper-proof entitlement activation.
- **Server-Controlled Entitlements**: Basic vs. Pro access boundaries enforced strictly on the API layer.

### 7. Revision History & Impact Proposals (Pro)
- **Immutable Revision Snapshots**: Save, browse, and restore historical versions of your product blueprints.
- **Structural Diff Engine**: Visual diff highlighting added, modified, moved, and removed nodes.
- **AI Change Proposals**: Review and selectively apply AI-recommended modifications without overwriting confirmed decisions.

---

## Plan Tiers & Entitlements

| Capability | Basic (Free) | Pro (Paid) |
| :--- | :--- | :--- |
| **Price** | **Rp 0 / Free** | **Rp 149k / 30 Days** or **Rp 399k / 90 Days** |
| **Active Projects** | Up to 3 projects | Expanded / Unrestricted |
| **Hosted Build Packs** | 5 lifetime | 30 per 30-day billing slice |
| **Refinements** | Up to 5 per Build Pack | Unrestricted per entitlement policy |
| **Gemini BYOK** | Unlimited (bring your key) | Unlimited (bring your key) |
| **Agent Export Adapters** | All adapters (Codex, Gemini, Claude) | All adapters + ZIP bundle |
| **Version History & Diff** | Current version | Full historical snapshots & visual diff |
| **AI Change Proposals** | Basic | Advanced structural impact analysis |

---

## Tech Stack

```text
┌────────────────────────────────────────────────────────┐
│               Frontend Application (SPA)               │
│  React 18 • TypeScript 5.5 • Vite 6 • Tailwind CSS     │
│  Motion for React • @xyflow/react • Dagre • Lucide     │
└───────────────────────────┬────────────────────────────┘
                            │ REST / JSON
                            ▼
┌────────────────────────────────────────────────────────┐
│             Edge Server Runtime (Worker)               │
│  Cloudflare Workers • Hono v4 Edge Router • Zod        │
└──────────────┬───────────────────────────┬─────────────┘
               │                           │
               ▼                           ▼
┌───────────────────────────────┐ ┌───────────────────────┐
│  Supabase PostgreSQL & Auth   │ │  Google Gemini Studio │
│  • Row-Level Security (RLS)   │ │  • Gemini Flash API   │
│  • Idempotent Migrations      │ │  • AES-256-GCM BYOK   │
│  • Tenant-Isolated Stores     │ └───────────────────────┘
└───────────────────────────────┘              │
                                  ┌────────────▼──────────┐
                                  │ Midtrans Snap Gateway │
                                  │ • SHA-512 Verification│
                                  │ • QRIS / VA / GoPay   │
                                  └───────────────────────┘
```

---

## Monorepo Structure

```text
rangkai/
├── apps/
│   └── web/
│       ├── server/          # Hono Edge API routes & server stores
│       │   ├── ai/          # Gemini provider & AES-256-GCM encryption
│       │   ├── app.ts       # Main Hono application routing & middleware
│       │   ├── auth.ts      # Supabase Auth middleware & context helpers
│       │   ├── billing-store.ts # Midtrans payment & entitlement store
│       │   ├── planning-service.ts # Adaptive planning orchestration
│       │   └── usage-store.ts   # Server-side quota ledger
│       ├── src/             # React SPA client application
│       │   ├── components/  # Blueprint canvas, App shell, UI components
│       │   ├── lib/         # API clients, hooks, state management
│       │   └── pages/       # Landing, Builder, Pack, Export, Billing, Settings
│       ├── e2e/             # Playwright end-to-end test suites
│       ├── vite.config.ts   # Vite client & SSR build configuration
│       └── wrangler.jsonc   # Cloudflare Workers configuration
├── packages/
│   ├── shared/              # Shared domain logic, Zod schemas, compilers, adapters
│   │   └── src/
│   │       ├── domain/      # Build pack compiler, patch engine, state machine
│   │       ├── schema/      # Zod schemas for blueprint, planning, buildpack
│   │       └── adapters/    # Codex, Gemini, Claude Code markdown renderers
│   └── design-tokens/       # Design system tokens, color palettes, motion configs
├── supabase/
│   └── migrations/          # Ordered PostgreSQL migrations with RLS policies
├── docs/
│   ├── MASTER_SPEC.md       # Canonical product and architecture specification
│   ├── DEPLOYMENT.md        # Production deployment & operations runbook
│   └── PROGRESS.md          # Current implementation & test status
├── CONTRIBUTING.md          # Contribution guidelines & code hygiene
├── SECURITY.md              # Security model & vulnerability reporting
└── package.json             # Root monorepo workspace configuration
```

---

## Getting Started (Local Development)

### Prerequisites
- **Node.js**: v20.x or higher
- **pnpm**: v9.x (`corepack enable pnpm`)
- **Docker Desktop**: (Optional, for local Supabase)

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/rzqllh/Rangkai.git
cd Rangkai
pnpm install
```

### 2. Configure Environment Variables
Copy the environment template files:

```bash
# Root environment
cp .env.example .env.local

# Cloudflare Worker local secrets
cp apps/web/.dev.vars.example apps/web/.dev.vars
```

On Windows PowerShell:
```powershell
Copy-Item .env.example .env.local
Copy-Item apps/web/.dev.vars.example apps/web/.dev.vars
```

Fill in your Supabase URL, Supabase Anon Key, and Gemini API Key in `.env.local` and `apps/web/.dev.vars`.

### 3. Start Local Development Server
```bash
pnpm --filter @rangkai/web dev
```

Visit `http://localhost:5173` in your browser.

---

## Quality Assurance & Verification

Run the full verification suite across all packages:

```bash
# 1. Typecheck all workspace packages (0 errors)
pnpm typecheck

# 2. Lint all workspace packages (0 errors, 0 warnings)
pnpm lint

# 3. Run all unit & integration tests (276 tests passing)
pnpm test

# 4. Build production bundle (Client SPA + Cloudflare Worker SSR)
pnpm build

# 5. Run Playwright E2E suites (24 tests passing)
pnpm --filter @rangkai/web test:e2e
```

---

## Deployment (Cloudflare Workers & Wrangler)

Rangkai deploys as a single unified service on **Cloudflare Workers** with static asset binding.

### 1. Configure Cloudflare Secrets
```bash
cd apps/web

# Supabase secrets
wrangler secret put SUPABASE_URL
wrangler secret put SUPABASE_ANON_KEY
wrangler secret put SUPABASE_SERVICE_ROLE_KEY

# Gemini AI Key
wrangler secret put GEMINI_API_KEY

# 32-byte hex secret for BYOK encryption (AES-256-GCM)
# Generate: openssl rand -hex 32
wrangler secret put BYOK_ENCRYPTION_SECRET

# Midtrans Configuration
wrangler secret put MIDTRANS_SERVER_KEY
wrangler secret put MIDTRANS_IS_PRODUCTION
```

### 2. Build & Deploy
```bash
# From repository root
pnpm install --frozen-lockfile
pnpm build

# Deploy via Wrangler
cd apps/web
pnpm dlx wrangler@latest deploy
```

For complete step-by-step production operations, see [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

---

## Documentation Index

| Document | Description |
| :--- | :--- |
| [`docs/MASTER_SPEC.md`](docs/MASTER_SPEC.md) | **Canonical Single Source of Truth** for product requirements and technical architecture |
| [`PRODUCT.md`](PRODUCT.md) | Durable product operating context and boundaries |
| [`DESIGN.md`](DESIGN.md) | Visual design system, color tokens, and motion contract |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | Production deployment, Supabase migration, and rollback runbook |
| [`docs/PROGRESS.md`](docs/PROGRESS.md) | Verified implementation status and test metrics |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Monorepo conventions, branch hygiene, and PR standards |
| [`SECURITY.md`](SECURITY.md) | Security boundaries, BYOK encryption, and vulnerability disclosure |

---

## License

Copyright © 2026 Rangkai. All rights reserved.
