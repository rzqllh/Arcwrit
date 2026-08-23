# Phase 2 — Adaptive Builder Design

**Document Version:** 1.0.0  
**Date:** 2026-08-23  
**Status:** Approved for Implementation Planning  
**Target Milestone:** Phase 2 (Adaptive Builder)  
**Authoritative Reference:** `docs/MASTER_SPEC.md` (Sections 8, 9, 12, 13, 14, 15, 17, 18, 21, 22)

---

## 1. Scope

Phase 2 delivers the core interactive planning experience of Rangkai: the **Adaptive Builder**.
It encompasses:
- AI-assisted idea normalization and seed blueprint generation.
- The one-question-at-a-time adaptive grilling loop.
- Live canonical blueprint graph synthesis and real-time validation.
- Dual-pane desktop and responsive mobile tabbed builder workspaces.
- Interactive React Flow visualization with Dagre hierarchical layout and an accessible outline alternative.
- Multi-dimensional readiness scoring and unresolved decision management.
- Manual structural blueprint editing operations (rename, move, priority, phase, assumption confirmation).

---

## 2. Source Requirements

Requirements derived directly from `docs/MASTER_SPEC.md`:
- **Section 8 (Builder Experience):** Left pane for questions, right pane for live graph; mobile tab switching (`Pertanyaan` and `Blueprint`); accessible tree outline; selected node inspector.
- **Section 9 (Adaptive Planning Engine):** Single-question flow; 5 core planning axes; 3 decision states (`confirmed`, `assumed`, `unresolved`); multi-dimensional readiness model (0.00–1.00); contradiction detection; subtype classification (saas, internal_tool, marketplace, content_platform, mobile_app, custom).
- **Section 12 (Technical Architecture):** React 19 + Vite + Tailwind CSS 4; Cloudflare Worker API runtime; Hono framework; Supabase Auth/Postgres; Gemini capability-based model routing.
- **Section 13 (Data Model):** `planning_sessions` and `answers` tables with RLS and owner isolation.
- **Section 14 (API Contracts):** `/api/v1/projects/:id/planning-sessions`, `/api/v1/planning-sessions/:id/answers`, `/api/v1/projects/:id/blueprint`.
- **Section 15 (AI Execution):** Structured JSON output via Zod schemas, 1-turn repair prompts, and deterministic fallbacks.
- **Section 22 (Delivery Plan & Exit Gate):** Golden fixtures for 6 launch subtypes, all decisions captured in canonical state.

---

## 3. Existing Foundations Reused

Phase 2 builds on verified Phase 0 and Phase 1 foundations:
- `packages/shared/src/schema/buildPack.ts`: `blueprintNodeSchema`, `blueprintDependencySchema`, `blueprintSchema`.
- `packages/shared/src/schema/blueprintValidation.ts`: `validateBlueprint` (tree hierarchy, acyclic DAG verification, parent-child constraints).
- `packages/shared/src/domain/stateMachine.ts`: `planningSessionTransitions`.
- `packages/shared/src/domain/entitlements.ts`: `canCreateProject`, `canUseProFeatures`, `resolvePlanLimits`.
- `packages/design-tokens`: Color scales, typography, elevation, and motion tokens.
- `apps/web/server`: Hono router, Supabase JWT auth middleware, error handling envelope.

---

## 4. Explicit Non-Goals

Phase 2 explicitly excludes:
- Final Build Pack document compilation and markdown renderers (Phase 3).
- ZIP packaging and Codex/Gemini/Claude export adapters (Phase 3).
- Hosted quota consumption/accounting ledger and credit reservations (Phase 4).
- User BYOK AES-GCM credential encryption, management, or execution (Phase 4).
- Midtrans payment checkout, webhooks, and Pro entitlement grants (Phase 5).
- Pro multi-version history, diffing, and AI impact analysis proposals (Phase 5).

---

## 5. Canonical Planning State

The canonical planning state is the single source of truth for the project during planning.
It is modeled in `@rangkai/shared` and persisted in Supabase:
- **Project Intent:** `idea_text`, `normalized_context` (domain, target user, primary problem, subtype).
- **Blueprint Hierarchy:** `nodes` (Product root, Module, Feature, Subfeature) and `dependencies` (acyclic DAG).
- **Decision Provenance:** Each node tracks `decisionState` (`confirmed`, `assumed`, `unresolved`) and `sourceAnswerIds`.
- **Readiness:** Multi-dimensional score object (`problem_user`, `first_success`, `scope_boundary`, `business_rules`, `technical_stack`, `data_entities`).
- **Unresolved Register:** Explicit list of deferred/skipped questions requiring user resolution.

---

## 6. Persistence Model

Database tables added in `supabase/migrations/202608230001_phase_2_adaptive_builder.sql`:

```sql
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
```

Transaction boundary: Answering a question saves the answer record and atomically updates `current_blueprint`, `readiness`, and `current_question` on the planning session.

---

## 7. Adaptive Question Lifecycle

1. **Session Start:** User creates session with idea text -> Engine normalizes idea -> Seeds root node & initial modules -> Generates `firstQuestion` -> Returns state.
2. **Question Presentation:** Engine presents exactly one question with `topic`, `prompt`, `whyItMatters`, `answerType`, and recommended options.
3. **Answer Submission:** User selects options, inputs custom text, skips, or selects "AI pilih".
4. **Patch Synthesis:** AI synthesizes a `blueprintPatch` of atomic operations (`addNode`, `updateNode`, `moveNode`, `removeNode`, `addDependency`, `removeDependency`).
5. **Validation & State Update:** Engine applies patch via `applyBlueprintPatch` with `validateBlueprint` constraints.
6. **Readiness Evaluation:** Engine recalculates multi-dimensional readiness.
7. **Next Step Decision:** If `readyForGeneration` or budget reached -> unlocks review/finalize; otherwise selects next targeted question.

---

## 8. Decision & Provenance Semantics

- `confirmed`: Explicitly chosen or approved by the user. Visually represented by solid mint border and checkmark badge.
- `assumed`: Inferred by the AI (e.g. via "AI pilih" or initial idea normalization). Visually marked with dashed amber border and "AI Asumsi" tag. Users can confirm assumptions with one click in the Node Inspector.
- `unresolved`: Question skipped or deferred. Tracked in `unresolved_decisions` register. Visually indicated with dotted coral border.
- **Provenance Tracking:** Every node stores `sourceAnswerIds: string[]` linking it back to the specific questions and answers that created or modified it.

---

## 9. Readiness Model

Readiness is evaluated across 6 core product dimensions:
1. `problem_user`: Target audience and core pain point clarity.
2. `first_success`: First core action and immediate value delivery path.
3. `scope_boundary`: Clear MVP feature inclusions and non-goals.
4. `business_rules`: Core logic, workflows, and edge case handling.
5. `technical_stack`: Delivery medium, platform target, and constraints.
6. `data_entities`: Key domain entities and relationships.

Overall readiness (0.00–1.00) is a weighted sum. `readyForGeneration` is true when overall score >= 0.70 and zero critical blockers remain.

---

## 10. Contradiction Handling

When an answer contradicts a previously confirmed decision or node:
- The AI planning engine detects the contradiction during question selection/patch derivation.
- It generates a specific contradiction resolution question highlighting the conflicting statements: `"Anda sebelumnya memilih X, tetapi kini memilih Y. Bagaimana hubungan keduanya?"`.
- The existing node is not silently overwritten until the user resolves the conflict.

---

## 11. AI Provider Boundary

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

Capability model routing:
- `fast`: `gemini-2.5-flash` (Token limit 1024, fast classification).
- `balanced`: `gemini-2.5-flash` (Token limit 4096, idea normalization & patch synthesis).
- `deep`: `gemini-2.5-pro` (Token limit 8192, contradiction detection & readiness review).

---

## 12. Structured Output Validation

All AI responses must strictly conform to Zod schemas:
- `ideaNormalizationOutputSchema`
- `questionSelectionOutputSchema`
- `blueprintPatchOpSchema`

Error handling and repair protocol:
1. Parse JSON and validate against Zod schema.
2. If parsing fails, trigger a 1-turn repair prompt supplying the schema error diff.
3. If repair fails, fall back to safe deterministic default question/patch without failing the HTTP request.

---

## 13. API Design

All endpoints under `/api/v1` require `Authorization: Bearer <supabase_jwt>`:

1. `POST /api/v1/projects/:id/planning-sessions`
   - Input: `{ idea: string }`
   - Output: `PlanningSessionDetailResponse` (status 201)
2. `GET /api/v1/planning-sessions/:id`
   - Output: `PlanningSessionDetailResponse`
3. `POST /api/v1/planning-sessions/:id/answers`
   - Input: `{ questionId: string, answer: AnswerInput, decisionState: DecisionState }`
   - Output: `PlanningSessionDetailResponse`
4. `POST /api/v1/planning-sessions/:id/review`
   - Output: `{ readiness: ReadinessScore, unresolved: UnresolvedDecision[], summary: string }`
5. `PATCH /api/v1/projects/:id/blueprint`
   - Input: `{ operations: BlueprintPatchOp[] }`
   - Output: `{ blueprint: Blueprint }`

---

## 14. Builder UI Architecture

- **Desktop (>= 1024px):** Dual-pane workspace.
  - Left pane (440px): Question card, "Kenapa ini penting", recommendation badges, option selectors, "AI pilih" button, and readiness dimension progress bars.
  - Right pane (flex): Canvas view toggle (Graph / Outline), React Flow visual canvas, and Node Inspector drawer.
- **Narrow/Mobile (< 1024px, 360px+):**
  - Tab navigation: `[Pertanyaan (1)]` and `[Blueprint (N)]`.
  - Outline view is the default on mobile for maximum touch ergonomics.
  - Answering a question remains on the Question tab while updating the blueprint node badge.

---

## 15. Blueprint Graph Architecture

- **React Flow Integration:** Derived visual layer; canonical state lives in `@rangkai/shared`.
- **Nodes:** Custom nodes for `Product`, `Module`, `Feature`, `Subfeature` with state badges (`confirmed`, `assumed`, `unresolved`).
- **Layout:** Dagre left-to-right (`LR`) tree layout computed dynamically whenever nodes or dependencies change.
- **Outline Fallback:** Accessible tree view with keyboard navigation and expand/collapse support.

---

## 16. Failure & Recovery Behavior

- **Draft Resilience:** Form answers and draft notes are cached in `sessionStorage` to prevent data loss on page refresh.
- **Optimistic UI:** Question submission displays immediate loading skeleton; rollback occurs if API returns error.
- **API Retries:** Network failures prompt a localized retry banner with cached answer state preserved.

---

## 17. Basic vs Pro Behavior

- **Basic Tier:** Full access to Adaptive Builder, standard question budget (15 questions), live blueprint visualization, and manual structural editing.
- **Pro Tier:** Access to deeper question budget (25 questions), advanced multi-tier dependency validation, and architectural trade-off analysis.

---

## 18. Testing Strategy

- **Unit Tests:** 100% schema validation coverage on planning contracts and patch engine in `@rangkai/shared`.
- **AI Contract Tests:** Mock `PlanningProvider` verifying structured schema serialization, repair, and error handling.
- **Component Tests:** Vitest + React Testing Library testing `<QuestionCard />`, `<BlueprintCanvas />`, `<BlueprintOutline />`, and `<NodeInspector />`.
- **Golden Fixture Tests:** AI planning harness validating 6 launch subtypes against canonical schemas.
- **E2E Tests:** Playwright testing complete user journey: Idea -> Questions -> Live Graph -> Manual Node Edit -> Readiness review.

---

## 19. Security / Authorization

- Supabase Row Level Security (RLS) on `planning_sessions` and `answers` ensuring users can only read and mutate their own sessions.
- Server-side JWT bearer authentication on all `/api/v1` routes.
- Secure environment management: `GEMINI_API_KEY` stored strictly on Cloudflare Worker server runtime; never exposed to browser.

---

## 20. Migration Considerations

- Migration `202608230001_phase_2_adaptive_builder.sql` applies non-destructively on top of Phase 1 schema.
- Uses `IF NOT EXISTS` for all tables, indexes, and RLS policies.
- Foreign keys cascade on delete from `projects` and `profiles`.

---

## 21. Open Questions

- *Resolved in Spec:* AI model selection is locked to Gemini 2.5 Flash / Pro capability routing.
- *Resolved in Spec:* Graph layout uses Dagre tree layout derived from canonical nodes.
- *No unresolved blockers remaining.*

---

## 22. Phase 2 Exit Gate

Phase 2 is considered complete when:
1. An authenticated user can submit an idea, answer 3+ adaptive questions, and see the blueprint grow in real time.
2. Every node in the blueprint has an explicit decision state (`confirmed`, `assumed`, `unresolved`).
3. Manual structural edits (add, edit, move, delete node) validate against acyclic graph rules.
4. Readiness score reflects resolved dimensions and unlocks review.
5. All 6 AI golden fixtures pass schema validation.
6. Full test suite (`typecheck`, `lint`, `test`, `build`, `test:e2e`) passes cleanly.
