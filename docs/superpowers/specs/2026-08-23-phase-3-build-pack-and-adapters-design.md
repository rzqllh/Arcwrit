# Phase 3: Build Pack Compiler, Deterministic Renderers & Launch Adapters — Design

**Status:** Ready for Implementation  
**Version:** 1.0  
**Date:** 2026-08-23  
**Source of Truth:** `docs/MASTER_SPEC.md` (Sections 10, 11, 14.4, 22, 23)

---

## 1. Overview & Objectives

Phase 3 transitions Rangkai from adaptive planning into delivering coding-agent-ready **Build Packs**.
The pipeline is strictly split into:
1. **Compilation Engine** (`packages/shared`): Pure, deterministic derivation of canonical `BasicBuildPack` or `ProBuildPack` from validated `Project`, `Blueprint`, and `PlanningSessionRecord` (with answers & decisions).
2. **Deterministic Markdown Renderer** (`packages/shared`): Pure Markdown generator from canonical Build Pack AST with stable section ordering and preserved decision states.
3. **Launch Adapters** (`packages/shared`): Adapters for `Codex` (`AGENTS.md`), `Gemini CLI / Antigravity` (`GEMINI.md`), and `Claude Code` (`CLAUDE.md`).
4. **ZIP Packaging Engine** (`packages/shared` / server): Structured archive builder mapping product, design, engineering, delivery, and agent-specific files.
5. **Finalization API & Export Endpoints** (`apps/web/server`): Atomic session finalization, build pack storage in `project_revisions`, and export downloads.
6. **Viewer & Export UI** (`apps/web`): Build Pack viewer on `/app/project/:id/pack` and Export hub on `/app/project/:id/export`.

---

## 2. Compiler Architecture (`BuildPackCompiler`)

```
Planning Session + Answers + Decisions
+ Project Metadata
+ Canonical Blueprint (DAG nodes & dependencies)
       │
       ▼
[ BuildPackCompiler.compile(input) ]
       │
       ├─► Validates minimum readiness & decision states
       ├─► Derives delivery phases & ordered tasks with requirement IDs
       ├─► Derives entities & data relationships
       ├─► Generates recommended tech stack based on subtype & engineering style
       ├─► Assembles project principles & instructions
       ├─► Builds decision register (confirmed, assumed, unresolved)
       │
       ▼
Canonical Build Pack AST (BasicBuildPack / ProBuildPack)
       │
       ▼
Zod Schema Validation & Traceability Validation (validateTraceability)
```

### Invariants:
- Canonical JSON is the source of truth; renderers are downstream only.
- Confirmed decisions, assumed decisions, and unresolved items preserve exact states.
- Every task references valid requirement/feature IDs.
- Pro-exclusive fields are strictly omitted from Basic packs.

---

## 3. Deterministic Markdown Renderer

The renderer converts `BasicBuildPack` or `ProBuildPack` into clean, human-readable, and agent-parsable Markdown:
- Consistent heading hierarchy (`#`, `##`, `###`).
- Alphabetically or topologically ordered lists.
- Stable IDs printed alongside items (`[REQ-xxx]`, `[TSK-xxx]`).
- Clear decision markers: `[CONFIRMED]`, `[ASSUMED]`, `[UNRESOLVED]`.
- No non-deterministic timestamps, random hashes, or external AI calls.

---

## 4. Agent Adapters & Common Interface

```ts
export interface BuildPackAdapter {
  id: "codex" | "gemini" | "claude";
  name: string;
  targetFilename: string; // "AGENTS.md" | "GEMINI.md" | "CLAUDE.md"
  render(pack: BasicBuildPack | ProBuildPack): string;
  files(pack: BasicBuildPack | ProBuildPack): Record<string, string>;
}
```

- **Codex Adapter**: Generates `AGENTS.md` containing project principles, scope boundaries, verification rules, directory map, and execution order.
- **Gemini CLI / Antigravity Adapter**: Generates `GEMINI.md` with system instructions, engineering style rules, and workflow phases.
- **Claude Code Adapter**: Generates `CLAUDE.md` with operational guidelines, project vocabulary, and verification commands.

---

## 5. ZIP Packaging Structure

```
rangkai-build-pack/
├── README.md
├── product/
│   ├── product-brief.md
│   ├── prd.md (Pro only)
│   ├── glossary.md (Pro only)
│   └── decisions.md
├── design/
│   ├── user-flows.md (Pro only)
│   └── screens.md (Pro only)
├── engineering/
│   ├── architecture.md
│   ├── data-model.md
│   ├── api-contracts.md (Pro only)
│   ├── security.md (Pro only)
│   └── testing.md (Pro only)
├── delivery/
│   ├── phases.md
│   ├── tasks.md
│   └── progress.md
└── agent/
    ├── AGENTS.md
    ├── GEMINI.md
    └── CLAUDE.md
```

---

## 6. Endpoints & Server Integration

- `POST /api/v1/planning-sessions/:id/finalize`: Atomically marks session complete, compiles canonical build pack, creates `project_revision` record, and returns the pack.
- `GET /api/v1/projects/:id/pack`: Retrieves current canonical build pack and revision number.
- `POST /api/v1/projects/:id/exports`: Accepts format (`markdown`, `zip`, `adapter`), adapter type (`codex`, `gemini`, `claude`), and returns downloadable text/binary stream.

---

## 7. Frontend Build Pack Viewer & Export UI

- **`/app/project/:id/pack`**:
  - Section navigator (Brief, Scope, Stack, Blueprint, Data Model, Delivery, Decisions).
  - Traceability badges showing covered features and requirement links.
  - Locked section previews for Pro features with clear contextual upgrade messaging.
- **`/app/project/:id/export`**:
  - Adapter selector (Codex, Gemini CLI/Antigravity, Claude Code).
  - Live markdown preview with copy-to-clipboard.
  - One-click `.md` download and complete `.zip` download.
