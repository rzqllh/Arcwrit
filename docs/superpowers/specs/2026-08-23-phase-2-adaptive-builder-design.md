# Phase 2 Adaptive Builder Detailed Design Specification

**Document Version:** 1.0.0  
**Date:** 2026-08-23  
**Status:** Approved for Implementation Planning  
**Target Milestone:** Phase 2 (Adaptive Builder)  
**Authoritative Reference:** `docs/MASTER_SPEC.md` (Sections 8, 9, 12, 13, 14, 15, 17, 18, 21, 22)

---

## 1. Executive Summary & Objectives

Phase 2 delivers the core interactive value proposition of Rangkai: the **Adaptive Builder**.

In Phase 1, users can authenticate, preserve an initial product idea, create draft projects, and manage project metadata in a secure, RLS-protected Cloudflare Worker + React application.

Phase 2 introduces the **one-question-at-a-time adaptive grilling loop**, **live canonical blueprint graph synthesis**, **manual structural editing**, and **transparent readiness evaluation** without implementing final Build Pack generation (Phase 3) or paid usage accounting/BYOK (Phase 4).

### Key Objectives

1. **AI-Driven Idea Normalization & Seed Synthesis:** Normalize raw product descriptions into structured domain context and seed an initial canonical blueprint root (`product` node) and top-level modules.
2. **Adaptive Question Engine:** Ask exactly one structured, high-leverage question at a time to resolve critical product boundaries, primary users, first-success actions, and business rules.
3. **Live Canonical Blueprint Graph:** Transform AI question responses into validated patch operations that mutate the single source of truth (`packages/shared/src/schema/buildPack.ts`).
4. **Interactive Builder UI (Dual-Pane Desktop & Tabbed Mobile):** Provide a focused question card on the left and an interactive React Flow canvas + accessible tree outline on the right, backed by node inspector editing.
5. **Readiness & Unresolved Register:** Maintain a transparent multi-dimensional readiness model (0.00–1.00) that unlocks the "Review & Generate" action once critical boundaries are resolved.

---

## 2. Architectural Boundaries & Non-Goals

### Included in Phase 2

- Gemini Planning Provider interface and Cloudflare Worker runtime integration via server-side environment secret (`GEMINI_API_KEY`).
- Capability-based AI model routing using aliases (`fast`, `balanced`, `deep`).
- Zod-enforced structured generation contracts for idea normalization and question/patch synthesis.
- Postgres tables `planning_sessions` and `answers` with full RLS and trigger policies.
- `/api/v1/projects/:id/planning-sessions`, `/api/v1/planning-sessions/:id`, `/api/v1/planning-sessions/:id/answers`, `/api/v1/planning-sessions/:id/review`, and `/api/v1/projects/:id/blueprint` endpoints.
- Client route `/app/projects/:id/builder` with dual-pane layout (desktop) and synchronized tabbed view (mobile).
- React Flow graph rendering with Dagre tree layout, custom node states (`confirmed`, `assumed`, `unresolved`), and node inspector drawer.
- Accessible Hierarchical Outline alternative to canvas graph.
- Manual blueprint editing operations: rename, edit description, add node, move node, remove node, change priority, confirm assumption, add/remove dependency.
- AI Golden Fixture evaluation harness for all 6 launch subtypes.

### Explicitly Out of Scope for Phase 2

- Final Build Pack document compilation and markdown renderers (Phase 3).
- ZIP packaging and Codex/Gemini/Claude export adapters (Phase 3).
- Hosted quota consumption/accounting ledger and credit reservations (Phase 4).
- User BYOK AES-GCM credential encryption, management, or execution (Phase 4).
- Midtrans payment checkout, webhooks, and Pro entitlement grants (Phase 5).
- Pro multi-version history, diffing, and AI impact analysis proposals (Phase 5).

---

## 3. Shared Domain Models & Schema Contracts (`@rangkai/shared`)

All state and network payloads are governed by strict Zod schemas defined in `@rangkai/shared`.

### 3.1 Planning Session & Answer Schemas

```ts
// packages/shared/src/schema/planning.ts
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
```

### 3.2 Blueprint Patch Operation Schemas

```ts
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

### 3.3 AI Structured Output Contracts

```ts
export const ideaNormalizationOutputSchema = z.object({
  normalizedTitle: z.string().min(1),
  summary: z.string().min(1),
  targetUser: z.string().min(1),
  primaryProblem: z.string().min(1),
  suggestedSubtype: z.enum([
    "saas",
    "internal_tool",
    "marketplace",
    "content_platform",
    "mobile_app",
    "custom",
  ]),
  initialNodes: z.array(blueprintNodeSchema),
  initialDependencies: z.array(blueprintDependencySchema).default([]),
  firstQuestion: adaptiveQuestionSchema,
  readiness: readinessScoreSchema,
});
export type IdeaNormalizationOutput = z.infer<typeof ideaNormalizationOutputSchema>;

export const questionSelectionOutputSchema = z.object({
  readiness: readinessScoreSchema,
  criticalGaps: z.array(z.string()),
  contradictions: z.array(z.string()).default([]),
  nextQuestion: adaptiveQuestionSchema.nullable(),
  blueprintPatch: z.array(blueprintPatchOpSchema).default([]),
  unresolvedAdditions: z.array(unresolvedDecisionSchema).default([]),
});
export type QuestionSelectionOutput = z.infer<typeof questionSelectionOutputSchema>;
```

---

## 4. AI Planning Provider & Capability Routing

### 4.1 Provider Architecture

```ts
// apps/web/server/ai/provider.ts
export interface StructuredGenerationInput<T> {
  modelAlias: "fast" | "balanced" | "deep";
  systemPrompt: string;
  userPrompt: string;
  responseSchema: z.ZodType<T>;
  temperature?: number;
  maxTokens?: number;
}

export interface PlanningProvider {
  generateStructured<T>(input: StructuredGenerationInput<T>): Promise<T>;
}
```

### 4.2 Capability Model Routing

| Alias | Default Model | Responsibility in Phase 2 | Token Limit |
|---|---|---|---|
| `fast` | `gemini-2.5-flash` | Text classification, quick title generation | 1,024 |
| `balanced` | `gemini-2.5-flash` | Idea normalization, adaptive question selection, blueprint patch synthesis | 4,096 |
| `deep` | `gemini-2.5-pro` | Contradiction analysis, deep readiness evaluation | 8,192 |

### 4.3 Deterministic Schema Repair & Fallback

If the model response fails Zod schema validation:
1. Attempt an automated single-turn repair prompt with the specific Zod validation errors.
2. If repair fails, fall back to safe deterministic default states without crashing the user session.

---

## 5. Database Schema & RLS (`supabase/migrations/202608230001_phase_2_adaptive_builder.sql`)

```sql
-- Phase 2 Tables: planning_sessions and answers

CREATE TABLE IF NOT EXISTS public.planning_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ready', 'finalizing', 'completed', 'abandoned', 'failed')),
  idea_text text NOT NULL,
  normalized_context jsonb NOT NULL DEFAULT '{}'::jsonb,
  current_blueprint jsonb NOT NULL DEFAULT '{"nodes": [], "dependencies": []}'::jsonb,
  readiness jsonb NOT NULL DEFAULT '{"overall": 0, "readyForGeneration": false, "dimensions": [], "criticalGaps": [], "unresolvedCount": 0}'::jsonb,
  unresolved_decisions jsonb NOT NULL DEFAULT '[]'::jsonb,
  current_question jsonb,
  question_budget integer NOT NULL DEFAULT 15,
  questions_asked integer NOT NULL DEFAULT 0,
  funding_source text NOT NULL DEFAULT 'hosted' CHECK (funding_source IN ('hosted', 'byok')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_planning_sessions_project ON public.planning_sessions (project_id);
CREATE INDEX IF NOT EXISTS idx_planning_sessions_owner ON public.planning_sessions (owner_id);

CREATE TABLE IF NOT EXISTS public.answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  planning_session_id uuid NOT NULL REFERENCES public.planning_sessions(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  question_id text NOT NULL,
  question_snapshot jsonb NOT NULL,
  answer jsonb NOT NULL,
  decision_state text NOT NULL CHECK (decision_state IN ('confirmed', 'assumed', 'unresolved')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_answers_session ON public.answers (planning_session_id);
CREATE INDEX IF NOT EXISTS idx_answers_owner ON public.answers (owner_id);

-- Enable RLS
ALTER TABLE public.planning_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answers ENABLE ROW LEVEL SECURITY;

-- Owner isolation policies
CREATE POLICY "Users can manage own planning sessions"
  ON public.planning_sessions
  FOR ALL
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Users can manage own answers"
  ON public.answers
  FOR ALL
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());
```

---

## 6. HTTP API Specification (`apps/web/server`)

All endpoints live under `/api/v1` and require `Authorization: Bearer <supabase_jwt>`.

### 6.1 `POST /api/v1/projects/:id/planning-sessions`
- **Request:** `{ "idea": "A habit tracking app for busy remote developers" }`
- **Behavior:**
  - Verifies project ownership.
  - Checks if an active session exists; resumes if present.
  - If new, executes idea normalization via `GeminiPlanningProvider`.
  - Creates root `product` node + initial module nodes.
  - Generates initial `readiness` and `firstQuestion`.
  - Persists session and returns `201 Created`.
- **Response:** `PlanningSessionDetailResponse`

### 6.2 `GET /api/v1/planning-sessions/:id`
- **Behavior:** Returns full planning session state: `currentQuestion`, `currentBlueprint`, `readiness`, `answersHistory`, `unresolvedDecisions`.

### 6.3 `POST /api/v1/planning-sessions/:id/answers`
- **Request:**
  ```json
  {
    "questionId": "q_first_success",
    "answer": { "selectedOptionIds": ["sale"], "customText": null },
    "decisionState": "confirmed"
  }
  ```
- **Behavior:**
  - Validates question ID matches `current_question.id`.
  - Saves answer record.
  - Calls `PlanningProvider` with answer history and current blueprint.
  - Applies generated `blueprintPatch` atomically using `validateBlueprint`.
  - Updates `readiness` and `current_question`.
  - If budget is reached or critical gaps are resolved, sets `readyForGeneration: true`.

### 6.4 `PATCH /api/v1/projects/:id/blueprint`
- **Request:** `{ "operations": [ { "op": "updateNode", "nodeId": "...", "changes": { "title": "New Title" } } ] }`
- **Behavior:**
  - Validates operations against `blueprintPatchOpSchema`.
  - Validates tree hierarchy and cyclic dependencies via `validateBlueprint`.
  - Atomically persists updated blueprint and updates session/project.

---

## 7. Frontend Builder Experience (`apps/web/src`)

### 7.1 Page Layout & Breakpoint Strategy

- **Desktop (>= 1024px):** Dual-pane layout.
  - **Left Pane (400px–480px fixed/resizable):** Sticky question card, why-it-matters explanation, AI recommendation badge, choice controls, custom other input, skip action, and dimension progress bars.
  - **Right Pane (Flex fill):** Interactive React Flow canvas with mini-map, controls, and top bar toggle for **Canvas Graph** vs **Hierarchical Outline**.
- **Narrow Screen (< 1024px, down to 360px):**
  - Tab bar: `[Pertanyaan (1)]` and `[Blueprint (X nodes)]`.
  - Answering a question remains on the Question tab while updating the badge counter and showing a subtle toast indicating added/updated nodes.
  - Outline view is the default view on mobile for maximum touch usability and performance.

### 7.2 React Flow Graph Visualization

- **Nodes:**
  - `ProductNode`: Purple accent border, root badge.
  - `ModuleNode`: Cyan accent border, module grouping.
  - `FeatureNode`: Mint accent border, priority badge (`must`, `should`, `could`).
  - `SubfeatureNode`: Slate card, itemized capabilities.
- **Node State Treatment:**
  - `confirmed`: Solid mint border, check icon.
  - `assumed`: Dashed amber border, AI tag.
  - `unresolved`: Dotted coral border, alert tag.
- **Layout:** Dagre auto-layout running left-to-right (`LR`) with smooth edge curves.
- **Interactivity:**
  - Click node: Opens Selected Node Inspector Drawer.
  - Pan / Zoom / Fit View controls.

### 7.3 Selected Node Inspector Drawer

Allows direct manipulation:
- Rename node title.
- Edit markdown description.
- Change priority (`must`, `should`, `could`, `wont_now`).
- Change delivery phase (`MVP`, `Phase 2`, `Future`).
- Toggle assumption status (`assumed` -> `confirmed`).
- Delete node (cascades to orphaned children after user confirmation).

---

## 8. Verification & Golden Fixture Evaluation

1. **Unit & Contract Testing:**
   - 100% test coverage on `adaptiveQuestionSchema`, `blueprintPatchOpSchema`, and `validateBlueprint`.
   - In-memory `PlanningSessionStore` and Hono route unit tests with mock `PlanningProvider`.
2. **AI Provider Golden Fixtures:**
   - Fixture verification against the 6 launch subtypes in `packages/shared/src/tests/fixtures/ai-golden/`.
   - Verify that idea normalization produces valid Zod output and zero dependency cycles across all golden fixtures.
3. **End-to-End Browser Tests (Playwright):**
   - User creates project -> Enters builder -> Answers 3 questions -> Verifies nodes appear in React Flow and Outline -> Performs manual node rename -> Checks readiness update.

---

## 9. Next Steps

Proceed directly to writing the Phase 2 Implementation Plan (`docs/superpowers/plans/2026-08-23-phase-2-adaptive-builder.md`).
