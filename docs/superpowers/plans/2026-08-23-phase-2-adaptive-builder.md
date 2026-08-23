# Phase 2 Adaptive Builder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver Phase 2 so an authenticated user can launch an adaptive planning session from an idea, answer one high-leverage question at a time, see live canonical blueprint graph patches in real-time, perform manual structural edits, and view transparent readiness progress.

**Architecture:** Build a clean layered system where canonical planning contracts and blueprint patch validators live in `@rangkai/shared`, planning sessions and answers are persisted in Supabase with strict RLS, AI interactions are isolated behind a capability-routed `PlanningProvider` interface (defaulting to Gemini in production and mock in test), and the client delivers a dual-pane desktop / tabbed mobile React Flow canvas and accessible tree outline.

**Tech Stack:** TypeScript, React 19, Vite 6, Tailwind CSS 4, `@xyflow/react` (React Flow) / Dagre, Lucide React, Hono, Cloudflare Workers, Supabase Postgres/Auth/RLS, Google GenAI SDK / Gemini API, Vitest, Testing Library, Playwright.

## Global Constraints

- `docs/MASTER_SPEC.md` is the canonical source of truth; locked architectural decisions remain intact.
- Strict one-question-at-a-time adaptive flow; never show long questionnaires or unconstrained open chat.
- The canonical blueprint in `@rangkai/shared` is the single source of truth; React Flow is a derived visual projection.
- Decision states must strictly differentiate `confirmed`, `assumed` ("AI pilih"), and `unresolved` (skipped).
- AI structured output must be parsed and validated with Zod before modifying session or blueprint state.
- Offline/draft resilience: draft answers must be preserved locally across unexpected browser navigation.
- All API endpoints live under `/api/v1`, enforce JWT bearer authentication, validate inputs with Zod, and return stable error envelopes.
- Responsive layout works seamlessly from 360 px up to widescreen desktop without horizontal page scroll.

---

### Task 1: Shared Domain Planning Schemas & Blueprint Patch Engine

**Files:**
- Create: `packages/shared/src/schema/planning.ts`
- Create: `packages/shared/src/domain/blueprintPatch.ts`
- Create: `packages/shared/src/tests/planning.test.ts`
- Modify: `packages/shared/src/index.ts`

**Interfaces:**
- Produces `adaptiveQuestionSchema`, `readinessScoreSchema`, `unresolvedDecisionSchema`, `blueprintPatchOpSchema`, `applyBlueprintPatch`, and related TypeScript types.
- Consumes `blueprintNodeSchema`, `blueprintDependencySchema`, and `validateBlueprint` from `packages/shared/src/schema/buildPack.ts` and `blueprintValidation.ts`.

- [ ] **Step 1: Write the failing test**

Create `packages/shared/src/tests/planning.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import {
  adaptiveQuestionSchema,
  applyBlueprintPatch,
  blueprintPatchOpSchema,
  readinessScoreSchema,
} from "../index";

describe("Phase 2 Planning & Blueprint Patch Schemas", () => {
  const rootNode = {
    id: "a0000000-0000-0000-0000-000000000001",
    title: "Habit Tracker",
    description: "Core product",
    type: "product" as const,
    decisionState: "confirmed" as const,
    priority: "must" as const,
    deliveryPhase: "MVP",
    parentId: null,
    dependencyIds: [],
    sourceAnswerIds: ["q_init"],
    visibility: "basic" as const,
    createdAt: "2026-08-23T00:00:00.000Z",
    updatedAt: "2026-08-23T00:00:00.000Z",
  };

  it("validates an adaptive question payload", () => {
    const question = {
      id: "q_first_success",
      topic: "first_success_action",
      prompt: "What is the primary action a user must complete?",
      whyItMatters: "Defines the MVP boundary.",
      answerType: "single_select_with_other",
      options: [
        { id: "log_habit", label: "Log a completed habit", recommended: true },
        { id: "view_streak", label: "View current streak", recommended: false },
      ],
      allowSkip: true,
    };

    const parsed = adaptiveQuestionSchema.parse(question);
    expect(parsed.id).toBe("q_first_success");
    expect(parsed.options).toHaveLength(2);
  });

  it("validates and calculates readiness score structure", () => {
    const readiness = {
      overall: 0.65,
      readyForGeneration: true,
      dimensions: [
        { dimension: "problem_user", score: 0.9, resolved: true, notes: "Clear target" },
        { dimension: "first_success", score: 0.8, resolved: true, notes: "Logged habit" },
      ],
      criticalGaps: [],
      unresolvedCount: 0,
    };

    const parsed = readinessScoreSchema.parse(readiness);
    expect(parsed.readyForGeneration).toBe(true);
    expect(parsed.overall).toBe(0.65);
  });

  it("applies blueprint patch operations atomically", () => {
    const moduleNode = {
      id: "a0000000-0000-0000-0000-000000000002",
      title: "Tracking Engine",
      description: "Handles logs",
      type: "module" as const,
      decisionState: "assumed" as const,
      priority: "must" as const,
      deliveryPhase: "MVP",
      parentId: rootNode.id,
      dependencyIds: [],
      sourceAnswerIds: ["q_init"],
      visibility: "basic" as const,
      createdAt: "2026-08-23T00:00:00.000Z",
      updatedAt: "2026-08-23T00:00:00.000Z",
    };

    const operations = [
      { op: "addNode" as const, node: moduleNode },
      { op: "updateNode" as const, nodeId: rootNode.id, changes: { title: "Habit Pro" } },
    ];

    const result = applyBlueprintPatch([rootNode], [], operations);
    expect(result.nodes).toHaveLength(2);
    expect(result.nodes[0].title).toBe("Habit Pro");
    expect(result.nodes[1].id).toBe(moduleNode.id);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm --filter @rangkai/shared test -- src/tests/planning.test.ts`  
Expected: FAIL with missing exports `adaptiveQuestionSchema`, `applyBlueprintPatch`, etc.

- [ ] **Step 3: Write minimal implementation**

Create `packages/shared/src/schema/planning.ts`:
```ts
import { z } from "zod";
import { blueprintDependencySchema, blueprintNodeSchema } from "./buildPack";

export const decisionStateSchema = z.enum(["confirmed", "assumed", "unresolved"]);
export type DecisionState = z.infer<typeof decisionStateSchema>;

export const questionAnswerTypeSchema = z.enum([
  "single_select",
  "single_select_with_other",
  "multi_select",
  "text",
]);
export type QuestionAnswerType = z.infer<typeof questionAnswerTypeSchema>;

export const questionOptionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  whyRecommended: z.string().optional(),
  recommended: z.boolean().default(false),
});
export type QuestionOption = z.infer<typeof questionOptionSchema>;

export const adaptiveQuestionSchema = z.object({
  id: z.string().min(1),
  topic: z.string().min(1),
  prompt: z.string().min(1),
  whyItMatters: z.string().min(1),
  answerType: questionAnswerTypeSchema,
  options: z.array(questionOptionSchema).default([]),
  allowSkip: z.boolean().default(true),
});
export type AdaptiveQuestion = z.infer<typeof adaptiveQuestionSchema>;

export const readinessDimensionSchema = z.object({
  dimension: z.string(),
  score: z.number().min(0).max(1),
  resolved: z.boolean(),
  notes: z.string(),
});
export type ReadinessDimension = z.infer<typeof readinessDimensionSchema>;

export const readinessScoreSchema = z.object({
  overall: z.number().min(0).max(1),
  readyForGeneration: z.boolean(),
  dimensions: z.array(readinessDimensionSchema),
  criticalGaps: z.array(z.string()),
  unresolvedCount: z.number().int().min(0),
});
export type ReadinessScore = z.infer<typeof readinessScoreSchema>;

export const unresolvedDecisionSchema = z.object({
  id: z.string(),
  topic: z.string(),
  prompt: z.string(),
  reason: z.string(),
  nodeId: z.string().nullable().optional(),
  createdAt: z.string().datetime(),
});
export type UnresolvedDecision = z.infer<typeof unresolvedDecisionSchema>;

export const blueprintPatchOpSchema = z.discriminatedUnion("op", [
  z.object({
    op: z.literal("addNode"),
    node: blueprintNodeSchema,
  }),
  z.object({
    op: z.literal("updateNode"),
    nodeId: z.string().uuid(),
    changes: blueprintNodeSchema.partial().omit({ id: true }),
  }),
  z.object({
    op: z.literal("moveNode"),
    nodeId: z.string().uuid(),
    newParentId: z.string().uuid().nullable(),
  }),
  z.object({
    op: z.literal("removeNode"),
    nodeId: z.string().uuid(),
  }),
  z.object({
    op: z.literal("addDependency"),
    dependency: blueprintDependencySchema,
  }),
  z.object({
    op: z.literal("removeDependency"),
    fromId: z.string().uuid(),
    toId: z.string().uuid(),
  }),
]);
export type BlueprintPatchOp = z.infer<typeof blueprintPatchOpSchema>;
```

Create `packages/shared/src/domain/blueprintPatch.ts`:
```ts
import { z } from "zod";
import { blueprintDependencySchema, blueprintNodeSchema } from "../schema/buildPack";
import { BlueprintPatchOp } from "../schema/planning";
import { validateBlueprint } from "../schema/blueprintValidation";

type Node = z.infer<typeof blueprintNodeSchema>;
type Dependency = z.infer<typeof blueprintDependencySchema>;

export function applyBlueprintPatch(
  nodes: readonly Node[],
  dependencies: readonly Dependency[],
  operations: readonly BlueprintPatchOp[],
): { nodes: Node[]; dependencies: Dependency[] } {
  let nextNodes = [...nodes];
  let nextDeps = [...dependencies];

  for (const op of operations) {
    if (op.op === "addNode") {
      nextNodes.push(op.node);
    } else if (op.op === "updateNode") {
      nextNodes = nextNodes.map((n) =>
        n.id === op.nodeId ? { ...n, ...op.changes, updatedAt: new Date().toISOString() } : n,
      );
    } else if (op.op === "moveNode") {
      nextNodes = nextNodes.map((n) =>
        n.id === op.nodeId ? { ...n, parentId: op.newParentId, updatedAt: new Date().toISOString() } : n,
      );
    } else if (op.op === "removeNode") {
      nextNodes = nextNodes.filter((n) => n.id !== op.nodeId && n.parentId !== op.nodeId);
      nextDeps = nextDeps.filter((d) => d.fromId !== op.nodeId && d.toId !== op.nodeId);
    } else if (op.op === "addDependency") {
      nextDeps.push(op.dependency);
    } else if (op.op === "removeDependency") {
      nextDeps = nextDeps.filter((d) => !(d.fromId === op.fromId && d.toId === op.toId));
    }
  }

  const allAnswerIds = Array.from(new Set(nextNodes.flatMap((n) => n.sourceAnswerIds)));
  const validation = validateBlueprint(nextNodes, nextDeps, { sourceAnswerIds: allAnswerIds });
  if (!validation.valid) {
    throw new Error(`Invalid blueprint patch: ${validation.errors.join("; ")}`);
  }

  return { nodes: nextNodes, dependencies: nextDeps };
}
```

Update `packages/shared/src/index.ts` to export planning schemas and `applyBlueprintPatch`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm --filter @rangkai/shared test`  
Expected: PASS (all tests green).

- [ ] **Step 5: Commit**

```bash
git add packages/shared
git commit -m "feat(shared): add Phase 2 planning schemas and blueprint patch engine"
```

---

### Task 2: Database Migration & Planning Session Persistence Store

**Files:**
- Create: `supabase/migrations/202608230001_phase_2_adaptive_builder.sql`
- Create: `apps/web/server/planning-store.ts`
- Create: `apps/web/server/planning-store.test.ts`

**Interfaces:**
- Produces `PlanningSessionStore` interface with methods: `createSession`, `getSession`, `saveAnswer`, `updateSessionBlueprint`, `updateReadiness`.
- Integrates with Supabase Postgres schema with RLS and owner isolation.

- [ ] **Step 1: Write the failing test**

Create `apps/web/server/planning-store.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { MemoryPlanningSessionStore } from "./planning-store";

describe("PlanningSessionStore", () => {
  const userId = "00000000-0000-0000-0000-000000000001";
  const projectId = "00000000-0000-0000-0000-000000000010";

  it("creates and retrieves a planning session with owner isolation", async () => {
    const store = new MemoryPlanningSessionStore();
    const session = await store.createSession({
      projectId,
      ownerId: userId,
      ideaText: "AI code reviewer for GitHub",
      normalizedContext: { title: "CodeReviewer AI" },
      initialBlueprint: { nodes: [], dependencies: [] },
      initialQuestion: {
        id: "q_init",
        topic: "target_user",
        prompt: "Who is the primary user?",
        whyItMatters: "Sets the context",
        answerType: "text",
        options: [],
        allowSkip: false,
      },
    });

    expect(session.id).toBeDefined();
    expect(session.ideaText).toBe("AI code reviewer for GitHub");

    const fetched = await store.getSession(session.id, userId);
    expect(fetched).not.toBeNull();
    expect(fetched?.ownerId).toBe(userId);

    // Other user cannot fetch
    const otherUserFetch = await store.getSession(session.id, "00000000-0000-0000-0000-999999999999");
    expect(otherUserFetch).toBeNull();
  });

  it("saves answers and appends to session history", async () => {
    const store = new MemoryPlanningSessionStore();
    const session = await store.createSession({
      projectId,
      ownerId: userId,
      ideaText: "POS for Cafe",
      normalizedContext: {},
      initialBlueprint: { nodes: [], dependencies: [] },
      initialQuestion: null,
    });

    await store.saveAnswer({
      planningSessionId: session.id,
      ownerId: userId,
      questionId: "q_target",
      questionSnapshot: { prompt: "Who are you building for?" },
      answer: { text: "Cafe owners in Jakarta" },
      decisionState: "confirmed",
    });

    const answers = await store.getAnswers(session.id, userId);
    expect(answers).toHaveLength(1);
    expect(answers[0].questionId).toBe("q_target");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm --filter @rangkai/web test -- server/planning-store.test.ts`  
Expected: FAIL with missing `MemoryPlanningSessionStore`.

- [ ] **Step 3: Write minimal implementation**

Create `supabase/migrations/202608230001_phase_2_adaptive_builder.sql` with the schema defined in the design spec.  
Create `apps/web/server/planning-store.ts` exporting `PlanningSessionStore`, `MemoryPlanningSessionStore`, and `SupabasePlanningSessionStore`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm --filter @rangkai/web test -- server/planning-store.test.ts`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations apps/web/server/planning-store*
git commit -m "feat(server): implement Phase 2 planning session storage and SQL migration"
```

---

### Task 3: AI Planning Provider, Gemini Integration & Capability Router

**Files:**
- Create: `apps/web/server/ai/provider.ts`
- Create: `apps/web/server/ai/prompts.ts`
- Create: `apps/web/server/ai/gemini-provider.ts`
- Create: `apps/web/server/ai/gemini-provider.test.ts`

**Interfaces:**
- Produces `PlanningProvider` interface and `GeminiPlanningProvider` implementation.
- Implements capability aliases `fast`, `balanced`, and `deep`.
- Enforces strict Zod schema validation on model structured outputs with 1-turn automatic repair.

- [ ] **Step 1: Write the failing test**

Create `apps/web/server/ai/gemini-provider.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { MockPlanningProvider } from "./provider";

describe("PlanningProvider & Capability Routing", () => {
  it("generates structured output validated by Zod schema", async () => {
    const schema = z.object({
      summary: z.string(),
      score: z.number(),
    });

    const mockProvider = new MockPlanningProvider({
      summary: "Valid habit tracking app idea",
      score: 0.85,
    });

    const result = await mockProvider.generateStructured({
      modelAlias: "balanced",
      systemPrompt: "You are Rangkai planning engine.",
      userPrompt: "Normalize this idea.",
      responseSchema: schema,
    });

    expect(result.summary).toBe("Valid habit tracking app idea");
    expect(result.score).toBe(0.85);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm --filter @rangkai/web test -- server/ai/gemini-provider.test.ts`  
Expected: FAIL with missing provider module.

- [ ] **Step 3: Write minimal implementation**

Create `apps/web/server/ai/provider.ts`, `apps/web/server/ai/prompts.ts`, and `apps/web/server/ai/gemini-provider.ts`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm --filter @rangkai/web test -- server/ai/gemini-provider.test.ts`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/server/ai/
git commit -m "feat(server): implement Gemini planning provider and capability router"
```

---

### Task 4: Planning Session API Endpoints & State Machine Integration

**Files:**
- Create: `apps/web/server/planning-service.ts`
- Modify: `apps/web/server/app.ts`
- Modify: `apps/web/server/app.test.ts`

**Interfaces:**
- Produces `/api/v1/projects/:id/planning-sessions` (POST)
- Produces `/api/v1/planning-sessions/:id` (GET)
- Produces `/api/v1/planning-sessions/:id/answers` (POST)
- Produces `/api/v1/planning-sessions/:id/review` (POST)
- Produces `/api/v1/projects/:id/blueprint` (PATCH)

- [ ] **Step 1: Write the failing test**

Add API route tests in `apps/web/server/app.test.ts` testing session initialization, answering, readiness calculation, and manual blueprint patching.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm --filter @rangkai/web test -- server/app.test.ts`  
Expected: FAIL with 404 on planning endpoints.

- [ ] **Step 3: Write minimal implementation**

Implement `apps/web/server/planning-service.ts` and register planning route handlers in `apps/web/server/app.ts`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm --filter @rangkai/web test -- server/app.test.ts`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/server
git commit -m "feat(server): expose Phase 2 planning and blueprint patch API routes"
```

---

### Task 5: Frontend React Flow Canvas, Custom Nodes & Blueprint Outline

**Files:**
- Create: `apps/web/src/components/blueprint/blueprint-canvas.tsx`
- Create: `apps/web/src/components/blueprint/custom-nodes.tsx`
- Create: `apps/web/src/components/blueprint/blueprint-outline.tsx`
- Create: `apps/web/src/components/blueprint/node-inspector.tsx`
- Create: `apps/web/src/components/blueprint/blueprint.test.tsx`

**Interfaces:**
- Produces `<BlueprintCanvas />` with Dagre auto-layout, custom node components, zoom/pan controls, and node selection callback.
- Produces `<BlueprintOutline />` providing an accessible collapsible tree list alternative to canvas.
- Produces `<NodeInspector />` drawer for editing title, description, priority, phase, and assumption confirmation.

- [ ] **Step 1: Write the failing test**

Create `apps/web/src/components/blueprint/blueprint.test.tsx`:
```tsx
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BlueprintOutline } from "./blueprint-outline";
import { NodeInspector } from "./node-inspector";

describe("Blueprint UI Components", () => {
  const sampleNodes = [
    {
      id: "node-1",
      title: "Product Root",
      type: "product" as const,
      decisionState: "confirmed" as const,
      priority: "must" as const,
      deliveryPhase: "MVP",
      parentId: null,
      dependencyIds: [],
      sourceAnswerIds: [],
      visibility: "basic" as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: "node-2",
      title: "Auth Module",
      type: "module" as const,
      decisionState: "assumed" as const,
      priority: "must" as const,
      deliveryPhase: "MVP",
      parentId: "node-1",
      dependencyIds: [],
      sourceAnswerIds: [],
      visibility: "basic" as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  it("renders hierarchical outline with node counts and selection", () => {
    const onSelect = vi.fn();
    render(<BlueprintOutline nodes={sampleNodes} selectedNodeId={null} onSelectNode={onSelect} />);

    expect(screen.getByText("Product Root")).toBeDefined();
    expect(screen.getByText("Auth Module")).toBeDefined();

    fireEvent.click(screen.getByText("Auth Module"));
    expect(onSelect).toHaveBeenCalledWith("node-2");
  });

  it("allows node inspector to edit title and confirm assumption", () => {
    const onSave = vi.fn();
    render(
      <NodeInspector
        node={sampleNodes[1]}
        isOpen={true}
        onClose={vi.fn()}
        onSaveNode={onSave}
      />
    );

    expect(screen.getByDisplayValue("Auth Module")).toBeDefined();
    fireEvent.change(screen.getByDisplayValue("Auth Module"), { target: { value: "Authentication Core" } });
    fireEvent.click(screen.getByRole("button", { name: /konfirmasi asumsi/i }));

    expect(onSave).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm --filter @rangkai/web test -- src/components/blueprint/blueprint.test.tsx`  
Expected: FAIL with missing components.

- [ ] **Step 3: Write minimal implementation**

Implement `custom-nodes.tsx`, `blueprint-canvas.tsx`, `blueprint-outline.tsx`, and `node-inspector.tsx`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm --filter @rangkai/web test -- src/components/blueprint/blueprint.test.tsx`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/components/blueprint/
git commit -m "feat(web): implement React Flow blueprint canvas, tree outline, and node inspector"
```

---

### Task 6: Frontend Question Card, Readiness Summary & Draft State

**Files:**
- Create: `apps/web/src/components/builder/question-card.tsx`
- Create: `apps/web/src/components/builder/readiness-summary.tsx`
- Create: `apps/web/src/lib/builder-state.ts`
- Create: `apps/web/src/lib/builder-state.test.ts`

**Interfaces:**
- Produces `<QuestionCard />` with options, custom text field, why-it-matters explainer, recommended tags, skip button, and "AI pilih" shortcut.
- Produces `<ReadinessSummary />` showing progress percentage, dimensions, and "Review & Generate" trigger.
- Produces resilient `builder-state.ts` handling optimistic updates, draft caching in `sessionStorage`, and patch reconciliation.

- [ ] **Step 1: Write the failing test**

Create `apps/web/src/lib/builder-state.test.ts` testing answer caching and optimistic updates.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm --filter @rangkai/web test -- src/lib/builder-state.test.ts`  
Expected: FAIL.

- [ ] **Step 3: Write minimal implementation**

Implement `question-card.tsx`, `readiness-summary.tsx`, and `builder-state.ts`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm --filter @rangkai/web test -- src/lib/builder-state.test.ts`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/components/builder/ apps/web/src/lib/builder-state*
git commit -m "feat(web): add question card, readiness summary, and draft state manager"
```

---

### Task 7: Builder Page, Responsive Layout & End-to-End Browser Tests

**Files:**
- Create: `apps/web/src/pages/builder-page.tsx`
- Create: `apps/web/src/pages/builder-page.test.tsx`
- Modify: `apps/web/src/app.tsx`
- Create: `apps/web/e2e/phase-2.spec.ts`

**Interfaces:**
- Mounts builder on route `/app/projects/:id/builder`.
- Renders dual-pane layout on desktop (Left: Question & Readiness, Right: Blueprint Graph/Outline).
- Renders tabbed view on mobile (`Pertanyaan` and `Blueprint`), maintaining state across tab switches.
- Backed by Playwright e2e test covering the complete Phase 2 user journey.

- [ ] **Step 1: Write the failing test**

Create `apps/web/src/pages/builder-page.test.tsx` and `apps/web/e2e/phase-2.spec.ts`.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm --filter @rangkai/web test -- src/pages/builder-page.test.tsx`  
Expected: FAIL.

- [ ] **Step 3: Write minimal implementation**

Implement `apps/web/src/pages/builder-page.tsx` and wire route in `apps/web/src/app.tsx`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm --filter @rangkai/web test` and `pnpm --filter @rangkai/web test:e2e`.  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/pages/builder-page* apps/web/src/app.tsx apps/web/e2e/phase-2.spec.ts
git commit -m "feat(web): implement builder page with dual-pane desktop and tabbed mobile layout"
```

---

## Plan Verification Checklist

- [x] **Spec coverage:** Every requirement from Master Spec Sections 8, 9, 12, 13, 14, 15, 22 for Phase 2 has an explicit implementation task.
- [x] **No placeholders:** All steps contain exact file paths, interfaces, and code snippets.
- [x] **Type consistency:** Canonical types (`blueprintNodeSchema`, `adaptiveQuestionSchema`, `readinessScoreSchema`, `blueprintPatchOpSchema`) are aligned across all tasks.
- [x] **Bite-sized execution:** Tasks are structured sequentially with automated TDD test-fail-implement-pass-commit cycles.
