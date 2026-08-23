# Contributing to Rangkai

Thanks for contributing to Rangkai.

Rangkai has a deliberately strict separation between **canonical product state** and **generated artifacts**. Most contribution mistakes become expensive when that boundary is blurred, so please read this document before changing domain, planning, export, billing, or persistence code.

## Source of Truth

For product and architecture decisions:

1. `docs/MASTER_SPEC.md`
2. `PRODUCT.md`
3. `DESIGN.md`
4. current source code and tests

If an implementation plan conflicts with `docs/MASTER_SPEC.md`, the master specification wins unless the specification itself is intentionally updated.

## Development Setup

Requirements:

- Node.js 20+
- pnpm
- Docker Desktop for local Supabase

Install:

```bash
pnpm install
```

Run the web app:

```bash
pnpm --filter @rangkai/web dev
```

Run Supabase locally when database/auth behavior is required:

```bash
pnpm dlx supabase@latest start
pnpm dlx supabase@latest db reset
```

## Architecture Rules

Please preserve these invariants:

- canonical structured state is the source of truth
- AI responses are validated with shared schemas before use
- `confirmed`, `assumed`, and `unresolved` are different states
- canonical IDs remain stable when an entity survives a revision
- React Flow / Dagre layout is derived UI state
- Markdown, ZIP, `AGENTS.md`, `GEMINI.md`, and `CLAUDE.md` are derived artifacts
- generated artifacts must never become independent product state
- tenant ownership is enforced server-side
- RLS remains enabled for user-owned database tables
- browser code never receives service-role or encryption secrets
- price, quota, payment state, and entitlement state are server-controlled

## Workflow

Keep changes scoped and dependency-aware.

A normal contribution should follow:

```text
inspect
→ reproduce
→ implement
→ focused tests
→ full verification
→ review diff
```

Avoid broad refactors inside feature work unless the refactor is required to make the behavior correct.

## Tests

Add tests for meaningful behavior rather than implementation trivia.

Before submitting:

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

For user-visible flows:

```bash
pnpm --filter @rangkai/web test:e2e
```

Do not:

- skip a failing test to make CI green
- weaken assertions without explaining why
- replace integration coverage with mocks that bypass the behavior being tested
- use live Gemini or Midtrans production calls in automated tests

## Database Changes

Create a new ordered migration under:

```text
supabase/migrations/
```

Requirements:

- preserve existing data where possible
- add RLS policies for user-owned tables
- consider idempotency and concurrent writes
- avoid relying on frontend validation for security
- test migrations locally before applying them to hosted environments

Never run destructive remote database commands as part of a contribution.

## AI Changes

Provider-specific logic belongs behind the provider boundary.

Model output must:

1. request structured output where supported
2. validate through Zod
3. fail safely when malformed
4. use bounded retry/repair behavior
5. never directly mutate canonical state without domain validation

AI prose is not a database schema.

## Build Pack and Export Changes

Compilation and rendering are separate concerns.

```text
canonical state
→ Build Pack compiler
→ validated Build Pack
→ renderer / adapter
```

Renderers should be deterministic for the same canonical input.

Do not call an AI model from a renderer.

## Security Changes

Be particularly careful around:

- Supabase RLS
- authentication callbacks
- BYOK encryption
- usage accounting
- Midtrans webhooks
- entitlement activation
- ZIP/file generation
- public error messages

Never commit credentials or real `.env` files.

## Pull Requests

A useful PR should explain:

- what changed
- why it changed
- which product/spec requirement it satisfies
- how it was tested
- whether it changes schema, security, billing, or entitlements

Keep PRs small enough to review but large enough to represent one coherent behavior.

## Commit Style

Examples:

```text
feat(builder): add planning recovery state
fix(auth): preserve callback return path
feat(export): add deterministic adapter manifest
fix(billing): make entitlement grant idempotent
docs: clarify hosted quota semantics
```

There is no prize for one commit per file.
