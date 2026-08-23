# Product

<!-- impeccable:product-schema 1 -->

> `docs/MASTER_SPEC.md` is the canonical source of truth. This file is a concise, durable operating context and does not replace its detailed requirements or locked decisions.

## Platform

web

## Stack

Rangkai is a pnpm monorepo targeting React, TypeScript, and Vite on the frontend; Tailwind CSS and shadcn/ui primitives for styling; Motion for React with narrowly scoped GSAP for motion; React Flow with Dagre for the blueprint; Hono on Cloudflare Workers for the API; Supabase Postgres, Auth, and RLS for data and authorization; Gemini for AI; Zod for shared validation; Midtrans for payments; and Vitest, Testing Library, and Playwright for testing. The product is deployed as one Cloudflare Worker with static assets and API routes.

## Users

The primary user is an AI-coding beginner or intermediate who has a rough software idea but struggles to turn it into a bounded, internally consistent plan before coding begins. They can operate Codex, Gemini CLI/Antigravity, or Claude Code and need those agents to stop guessing their intent.

The confirmed secondary user is a non-programmer product owner or small-business operator who needs a concrete plan to review with a developer or pass into an AI coding workflow. Experienced-developer and existing-repository workflows are later use cases, not part of the MVP.

## Product Purpose

Rangkai is a web-based planning tool that turns an unclear software idea into an editable structured blueprint and a coding-agent-ready Build Pack through an adaptive interview. Success means the user can resolve critical ambiguity, distinguish confirmed decisions from assumptions and unresolved items, and export a useful implementation package without repeatedly rebuilding context across AI sessions.

Rangkai plans software; it does not generate application source code.

## Positioning

Rangkai is not merely a PRD generator. Its distinct mechanism combines one-question-at-a-time adaptive planning, a live editable blueprint, explicit `confirmed`, `assumed`, and `unresolved` states, human approval before AI-proposed changes propagate, and one canonical project model rendered for multiple coding agents. Basic output remains genuinely usable; Pro monetizes depth, consistency, and revision intelligence.

## Operating Context

Rangkai is used before a new software project enters coding. A user starts with rough text and, when useful, limited image or Markdown/text attachments. Rangkai asks adaptive questions, updates the same structured blueprint, exposes contradictions and unresolved decisions, and lets the user review or edit the result before finalization. The resulting Build Pack is exported as Markdown or ZIP for Codex, Gemini CLI/Antigravity, or Claude Code.

The core workspace is split-screen on desktop and uses `Questions | Blueprint` tabs on narrow screens. The canonical hierarchy is Product → Module → Feature → Subfeature, enriched with phase, priority, dependency, and decision-state metadata.

## Capabilities and Constraints

- MVP scope is new-project planning from an idea. Brownfield analysis, feature work, bug fixing, audits, and refactors are later use cases.
- Authentication is required before the first AI call. Launch AI access uses hosted Gemini or Gemini BYOK only.
- AI-proposed impact patches never silently rewrite confirmed decisions; the user chooses what to apply.
- Basic users must be able to finish, edit, view, and export a usable Build Pack. Exact entitlements and pricing remain governed by `docs/MASTER_SPEC.md`.
- User-owned data is private by default. Secrets remain server-side or encrypted, masked, and excluded from logs; prompt content is excluded from analytics and error metadata.
- Native apps, PWA/offline behavior, direct Git operations, source-code generation, freeform whiteboarding, and multi-user real-time collaboration are outside the MVP.
- Production-launch decisions listed in `docs/MASTER_SPEC.md` remain open until explicitly resolved; this file does not resolve them.

## Brand Commitments

- Product name: Rangkai.
- Product promise: “Ubah ide acak jadi Build Pack yang siap dikerjakan.”
- Language: Indonesia-first, using technical English where it is clearer.
- Locked visual direction only: a light editorial landing and a dark builder workspace that still feel like one brand. Motion is semantic, with Motion for React as the default and GSAP reserved for justified complex sequences.
- Domain, trademark, and major-market naming checks remain required before identity investment.

## Evidence on Hand

- `docs/MASTER_SPEC.md`: canonical product specification, technical architecture, acceptance criteria, and locked decision register.
- `packages/shared`: implemented domain contracts, schemas, fixtures, and deterministic tests.
- `packages/design-tokens`: implemented theme and motion foundations, including reduced-motion behavior.
- No confirmed logo, customer proof, testimonials, case studies, press, or performance benchmarks are present. Future work must not fabricate them.

## Product Principles

1. Align before building: resolve critical ambiguity before producing an implementation plan.
2. Maintain one canonical truth: every view and export derives from the same versioned project state.
3. Keep propagation human-controlled: AI proposes impact; the user approves the mutation.
4. Stay useful before paid: a completed Basic workflow must produce a genuinely usable result.
5. Prefer minimum sufficient complexity: add only what the product problem and delivery constraints justify.

## Accessibility & Inclusion

Rangkai must work from 360 px through large desktop widths, remain fully operable by keyboard, show visible focus on light and dark surfaces, meet WCAG AA contrast, and use at least 44×44 CSS pixel targets for primary controls. Decision states never rely on color alone. Dialogs restore focus, important state changes are announced to screen readers, reduced-motion users receive equivalent instant feedback, and every graph has an accessible hierarchical outline that exposes the same information.
