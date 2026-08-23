# Phase 3: Build Pack & Adapters Implementation Plan

**Milestone:** Phase 3 — Build Pack & Adapters  
**Source of Truth:** `docs/MASTER_SPEC.md` (Sections 10, 11, 14.4, 22, 23)  
**Design Spec:** `docs/superpowers/specs/2026-08-23-phase-3-build-pack-and-adapters-design.md`

---

## Batches Overview

- **Batch P3-A: Compiler + Deterministic Renderer**
  - Task 1: Canonical Build Pack Compiler Domain Engine
  - Task 2: Deterministic Markdown Renderer
- **Batch P3-B: Adapters, ZIP Export, Server Endpoints & UI Closure**
  - Task 3: Agent Adapters (`Codex`, `Gemini`, `Claude`) & File Bundler
  - Task 4: Server Finalization, Revisions & Export Endpoints
  - Task 5: Build Pack Viewer & Export Hub Pages
  - Task 6: Phase 3 E2E Integration & Exit Gate Verification

---

## Batch P3-A: Compiler + Deterministic Renderer

### Task 1: Canonical Build Pack Compiler Engine
**Files:**
- Create: `packages/shared/src/domain/buildPackCompiler.ts`
- Create: `packages/shared/src/tests/buildPackCompiler.test.ts`
- Modify: `packages/shared/src/index.ts`

**Key Behaviors:**
- Takes `Project`, `Blueprint`, `PlanningSessionRecord`, and answers history.
- Pure function `compileBuildPack(input: BuildPackCompileInput): BasicBuildPack | ProBuildPack`.
- Generates valid `productBrief`, `scope`, `recommendedStack`, `blueprint` (sanitizing visibility according to pack level), `dataModel`, `delivery` (phases + tasks linked to feature IDs), `projectInstructions`, `decisionRegister`, and `unresolved`.
- Runs schema parsing (`basicBuildPackSchema` / `proBuildPackSchema`) and `validateTraceability`.
- Throws typed validation error if required canonical inputs or critical dimensions are missing.

### Task 2: Deterministic Markdown Renderer
**Files:**
- Create: `packages/shared/src/renderers/markdownRenderer.ts`
- Create: `packages/shared/src/tests/markdownRenderer.test.ts`
- Modify: `packages/shared/src/index.ts`

**Key Behaviors:**
- Pure function `renderBuildPackToMarkdown(pack: BasicBuildPack | ProBuildPack): string`.
- Renders byte-stable output with deterministic section ordering and stable list order.
- Clear indicators for decision states: `[CONFIRMED]`, `[ASSUMED]`, `[UNRESOLVED]`.
- No timestamps, random IDs, or AI generation calls.

---

## Batch P3-B: Adapters, ZIP Export, Server Endpoints & UI Closure

### Task 3: Agent Adapters & ZIP File Generator
**Files:**
- Create: `packages/shared/src/renderers/adapters/types.ts`
- Create: `packages/shared/src/renderers/adapters/codexAdapter.ts`
- Create: `packages/shared/src/renderers/adapters/geminiAdapter.ts`
- Create: `packages/shared/src/renderers/adapters/claudeAdapter.ts`
- Create: `packages/shared/src/renderers/adapters/index.ts`
- Create: `packages/shared/src/renderers/zipPackager.ts`
- Create: `packages/shared/src/tests/adapters.test.ts`

**Key Behaviors:**
- Common `BuildPackAdapter` contract producing agent-specific files (`AGENTS.md`, `GEMINI.md`, `CLAUDE.md`).
- `createZipPackage(pack, adapterId)` creates structured file map (`README.md`, `product/`, `design/`, `engineering/`, `delivery/`, `agent/`).

### Task 4: Server Finalization, Revisions & Export Endpoints
**Files:**
- Create: `apps/web/server/revision-store.ts`
- Create: `apps/web/server/revision-store.test.ts`
- Modify: `apps/web/server/app.ts`
- Modify: `apps/web/server/app.test.ts`

**Key Behaviors:**
- `POST /api/v1/planning-sessions/:id/finalize`: Atomically marks session complete, compiles canonical build pack, creates `project_revisions` record, and returns the pack.
- `GET /api/v1/projects/:id/pack`: Returns current canonical build pack.
- `POST /api/v1/projects/:id/exports`: Renders markdown, adapter, or ZIP archive.

### Task 5: Build Pack Viewer & Export Hub Pages
**Files:**
- Create: `apps/web/src/pages/pack-page.tsx`
- Create: `apps/web/src/pages/pack-page.test.tsx`
- Create: `apps/web/src/pages/export-page.tsx`
- Create: `apps/web/src/pages/export-page.test.tsx`
- Modify: `apps/web/src/app.tsx`
- Modify: `apps/web/src/lib/planning-api.ts`

**Key Behaviors:**
- `/app/project/:id/pack`: Section viewer with tabs, traceability badges, and locked Pro preview banners.
- `/app/project/:id/export`: Interactive adapter switch, markdown preview with copy action, download button.

### Task 6: Phase 3 E2E Integration & Exit Gate Verification
**Files:**
- Create: `apps/web/e2e/phase-3.spec.ts`

**Key Behaviors:**
- End-to-end user flow: Builder -> Finalize -> View Build Pack -> Export Markdown/ZIP -> Verify adapter content across desktop and mobile.
- Verify all items of Phase 3 Exit Gate.
