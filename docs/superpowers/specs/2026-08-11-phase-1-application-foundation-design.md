# Phase 1 Application Foundation Design

## Authority and scope

`docs/MASTER_SPEC.md` remains authoritative. This design narrows Phase 1 into one testable slice: a responsive React/Vite application on one Cloudflare Worker, Supabase Auth and RLS, landing-idea recovery through login, and authenticated project create/list/open/archive/restore. It stops before AI, planning sessions, billing, Build Pack generation, and Phase 2 builder behavior.

The user's instruction to complete Phase 1 without additional approval rounds confirms this Master-Spec-derived design and selects inline execution.

## Approaches considered

1. **One Cloudflare Vite application with integrated Hono Worker - selected.** `apps/web` owns React client, Hono `/api/v1`, and one Wrangler deployment. This matches current Cloudflare guidance, keeps one deployable unit, and avoids duplicate build orchestration.
2. **Separate web and Worker workspace packages.** Clear physical separation, but adds cross-package dev orchestration and static-asset handoff with no Phase 1 benefit.
3. **React client talking directly to Supabase.** Smallest code, but it weakens the locked versioned API boundary and makes later server-side validation harder.

## Architecture

- `apps/web/src` contains public/authenticated React surfaces, auth state, pending-idea session storage, and the typed API client.
- `apps/web/server` contains a Hono API, bearer-session verification through Supabase Auth, project handlers, and a Supabase-backed project store.
- `packages/shared` owns project request/response schemas and the existing three-active-project policy.
- `supabase/migrations` owns profiles/projects tables, constraints, RLS policies, auth-profile provisioning, timestamps, and race-safe Basic active-project enforcement.
- The Worker uses the user's access token and anon key for database access. It never uses or exposes a service-role key.

## Data flow

1. Landing stores the rough idea in `sessionStorage`; no network or AI call occurs.
2. Google OAuth or email magic link returns through `/auth/callback` using Supabase PKCE.
3. The authenticated user reaches `/app/new`, where the stored idea is restored for confirmation.
4. Project creation sends only validated project metadata to `/api/v1/projects`; Phase 1 does not invent an idea column or planning-session behavior.
5. Hono verifies the bearer token with `auth.getUser(token)`, then uses the same JWT under RLS for project access.
6. The dashboard lists active and archived projects, opens project foundations, archives recoverably, and restores only when the active limit allows it.

## API and persistence

- `GET /api/v1/health` is public.
- Project routes follow Master Spec section 14.1.
- Inputs use strict Zod contracts. Errors use the existing stable `{ error: { code, message, requestId, details? } }` envelope.
- The API checks `canCreateProject`; a PostgreSQL trigger serializes create/restore per owner and enforces three non-archived projects to close race conditions.
- Phase 1 has no Pro entitlement lookup. The trigger is explicitly Basic-only and must become entitlement-aware in the Phase 5 billing migration.
- Soft deletion sets `status = 'archived'` and `archived_at`; restore returns to `draft` and clears `archived_at`.

## Interface design

### Landing: Working Blueprint

Mode: Persuade. Light editorial surface using existing off-white, graphite, mint, violet, and coral tokens. The first viewport pairs the real idea form with a semantic example blueprint, so the mechanism is visible without a fake screenshot. Navigation contains only product identity and login. Copy stays concrete and contains no fabricated proof.

Design dials: variance 6, motion 3, density 4. One light theme, mint primary action, violet only for secondary structure, restrained radius system, no glow, no decorative motion, no testimonials, no fake customer logos, and no external imagery required because the product mechanism is demonstrated by a real accessible component.

### Application: Project Register

Mode: Operate. Dark graphite workspace using the existing builder theme. Projects render as a scan-friendly register rather than equal cards. Active capacity is always legible. Empty, loading, error, limit, archived, and restore states provide an immediate recovery action.

Design dials: variance 4, motion 2, density 6. Motion is limited to press/focus/state feedback and respects reduced motion. At 360 px, actions stack without horizontal page scroll and retain 44x44 targets.

## Accessibility and reliability

- Semantic landmarks, skip link, associated labels, `aria-live`/`role="alert"`, visible focus, WCAG AA contrast, and keyboard-complete actions.
- Landing and login use the light theme; authenticated routes use the builder theme. No mid-page theme inversion.
- Pending idea remains local until authenticated and is cleared after successful project creation.
- Requests show loading state, prevent duplicate submission, preserve recoverable input, and expose retry paths.
- Missing Supabase configuration produces an explicit setup state, never a blank page or leaked secret.

## Testing

- Shared schema tests protect strict project contracts.
- Hono request tests use a real app with an in-memory project store and injected authenticator; Supabase is the external boundary.
- Client tests cover pending-idea lifecycle, auth callback behavior, dashboard states, and project actions through behavior-visible outcomes.
- Migration verification checks owner isolation, grants, RLS, soft deletion, and Basic limit SQL through Supabase-local execution when available; static SQL is still reviewed because this checkout has no configured Supabase project.
- Final gate: frozen install, typecheck, lint, tests, production build, browser smoke at 360 px and desktop, detector, and screenshot review.
