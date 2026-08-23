# Phase 1 Application Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver Phase 1 so an authenticated user can recover a landing idea, create, list, open, archive, and restore projects without AI.

**Architecture:** Build one `apps/web` React/Vite application integrated with a Hono Cloudflare Worker through the official Cloudflare Vite plugin. Keep canonical project contracts in `@rangkai/shared`, enforce ownership and Basic project limits in Supabase RLS/Postgres, and keep client state thin.

**Tech Stack:** pnpm, TypeScript, React 19, Vite 6, Tailwind CSS 4, Cloudflare Vite plugin/Workers, Hono, Supabase JS/Postgres/Auth/RLS, Zod, Lucide React, Vitest, Testing Library.

## Global Constraints

- `docs/MASTER_SPEC.md` is the source of truth; locked decisions are unchanged.
- Node remains `>=20.0.0`; Vite stays on major 6 because Vite 7/8 require Node `^20.19.0 || >=22.12.0`.
- One Cloudflare Worker deployment serves static assets and `/api/v1`.
- All project endpoints are authenticated, Zod-validated, RLS-protected, and use the stable API error envelope.
- Basic accounts have no more than three non-archived projects.
- No AI call, service-role key, billing, planning-session API, or builder implementation is introduced.
- UI works from 360 px, uses 44x44 primary targets, visible focus, WCAG AA contrast, reduced-motion-safe feedback, and no color-only state.
- Landing is light editorial; authenticated surfaces use the dark builder theme.
- This checkout has no `.git`; preserve all files and skip commit commands.

---

### Task 1: Strict project contracts and application foundation

**Files:**

- Create: `packages/shared/src/schema/project.ts`
- Create: `packages/shared/src/tests/project.test.ts`
- Modify: `packages/shared/src/index.ts`
- Create: `apps/web/package.json`
- Create: `apps/web/tsconfig.json`
- Create: `apps/web/vite.config.ts`
- Create: `apps/web/vitest.config.ts`
- Create: `apps/web/wrangler.jsonc`
- Create: `apps/web/index.html`
- Modify: `eslint.config.mjs`

**Interfaces:**

- Produces strict `projectSchema`, `createProjectInputSchema`, `updateProjectInputSchema`, `projectListResponseSchema`, and inferred types.
- Produces a Cloudflare Vite SPA with `server/index.ts` as the Worker entry.

- [x] Write contract tests that reject unknown keys, invalid status/subtype/options, empty names, and malformed list counts.
- [x] Run `pnpm --filter @rangkai/shared test -- src/tests/project.test.ts`; expect RED because the schemas do not exist.
- [x] Implement only the tested strict schemas and export them from `@rangkai/shared`.
- [x] Add `apps/web` manifest/config using Vite 6, React, Cloudflare Vite plugin, Tailwind Vite plugin, Hono, Supabase JS, Lucide, Vitest, and Testing Library.
- [x] Run focused shared tests and `pnpm install`; expect GREEN and a lockfile update containing only Phase 1 dependencies.

### Task 2: Supabase schema, RLS, and race-safe project limit

**Files:**

- Create: `supabase/config.toml`
- Create: `supabase/migrations/202608110001_phase_1_foundation.sql`
- Create: `apps/web/server/project-store.ts`
- Create: `apps/web/server/project-store.test.ts`

**Interfaces:**

- Produces `ProjectStore` with `list`, `get`, `create`, `update`, `archive`, and `restore` methods.
- Persists `profiles` and `projects` exactly within Master Spec Phase 1 needs.

- [x] Write in-memory store contract tests for owner isolation, active count, archive timestamps, restore, missing project, and the three-project boundary.
- [x] Run the focused test; expect RED because `ProjectStore` and implementation are absent.
- [x] Add the SQL migration with constraints, unique `(owner_id, slug)`, indexes, timestamp/profile triggers, RLS, least-privilege grants, and advisory-lock Basic limit trigger.
- [x] Implement Supabase row mapping and explicit-column queries behind `ProjectStore`; never use `select('*')`.
- [x] Run focused tests; expect GREEN.

### Task 3: Authenticated project API

**Files:**

- Create: `apps/web/server/auth.ts`
- Create: `apps/web/server/app.ts`
- Create: `apps/web/server/index.ts`
- Create: `apps/web/server/app.test.ts`

**Interfaces:**

- Consumes project schemas and `ProjectStore`.
- Produces `/api/v1/health` and every project route from Master Spec section 14.1.

- [x] Write Hono request tests for missing/invalid bearer token, list, create, limit error, read, metadata update, archive, restore, strict validation, ownership 404, and stable request IDs.
- [x] Run `pnpm --filter @rangkai/web test -- server/app.test.ts`; expect RED because the app is absent.
- [x] Implement injected auth/store dependencies, production Supabase `auth.getUser(token)` verification, request IDs, Zod parsing, error mapping, and project handlers.
- [x] Run focused API tests; expect GREEN.

### Task 4: Auth and landing-idea recovery

**Files:**

- Create: `apps/web/src/lib/pending-idea.ts`
- Create: `apps/web/src/lib/pending-idea.test.ts`
- Create: `apps/web/src/lib/supabase.ts`
- Create: `apps/web/src/auth/auth-context.tsx`
- Create: `apps/web/src/pages/landing-page.tsx`
- Create: `apps/web/src/pages/login-page.tsx`
- Create: `apps/web/src/pages/auth-callback-page.tsx`
- Create: `apps/web/src/components/blueprint-preview.tsx`

**Interfaces:**

- Produces session-only pending-idea persistence and Google/email passwordless flows through `/auth/callback`.
- Produces light public surfaces with no pre-auth AI/network request for the idea.

- [x] Write pending-idea tests for trim, maximum length, restore, and clear behavior.
- [x] Write component tests showing landing submission stores the idea and login/callback returns authenticated users to `/app/new`.
- [x] Run focused tests; expect RED because the modules and pages are absent.
- [x] Implement controlled forms, Supabase PKCE OAuth/OTP calls, callback exchange, accessible status/error output, and semantic blueprint demonstration.
- [x] Run focused client tests; expect GREEN.

### Task 5: Dashboard and complete project lifecycle

**Files:**

- Create: `apps/web/src/lib/api.ts`
- Create: `apps/web/src/pages/dashboard-page.tsx`
- Create: `apps/web/src/pages/new-project-page.tsx`
- Create: `apps/web/src/pages/project-page.tsx`
- Create: `apps/web/src/pages/not-found-page.tsx`
- Create: `apps/web/src/components/app-shell.tsx`
- Create: `apps/web/src/app.tsx`
- Create: `apps/web/src/main.tsx`
- Create: `apps/web/src/app.test.tsx`

**Interfaces:**

- Consumes Supabase sessions and `/api/v1/projects`.
- Produces authenticated create/list/open/archive/restore behavior and guarded routes.

- [x] Write behavior tests for auth guard, loading, empty, error/retry, active capacity, create with restored idea, open, archive, restore, and limit recovery.
- [x] Run focused tests; expect RED because app routes and pages are absent.
- [x] Implement a minimal pathname router using browser History APIs, typed bearer API client, Project Register dashboard, creation form, and project-foundation page.
- [x] Run focused tests; expect GREEN.

### Task 6: Visual system, responsive finish, and exit gate

**Files:**

- Create: `apps/web/src/styles.css`
- Create: `apps/web/.env.example`
- Create: `apps/web/.dev.vars.example`
- Create: `DESIGN.md`
- Create: `.impeccable/design.json`
- Update: `docs/superpowers/plans/2026-08-11-phase-1-application-foundation.md`

**Interfaces:**

- Consumes existing `@rangkai/design-tokens` light and builder variables.
- Produces documented, responsive, accessible landing/auth/dashboard surfaces and reproducible environment setup.

- [x] Load Impeccable craft floor, then implement shared CSS, direction contract, skip link, focus states, loading/empty/error states, and 360 px collapse.
- [x] Run focused tests, typecheck, lint, and production build; fix related failures.
- [x] Start Vite, capture desktop and 360 px screenshots, run the Impeccable detector once, and batch-fix material findings.
- [x] Run finish review and document the built visual system in `DESIGN.md` with its sidecar.
- [x] Run `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build`.
- [x] Verify Phase 1 exit gate manually against fresh API/UI evidence and mark every completed plan checkbox.

