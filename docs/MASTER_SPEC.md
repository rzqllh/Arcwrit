# Rangkai — Master Product Spec & Technical Architecture

**Status:** MVP scope locked for implementation planning

**Version:** 1.0

**Date:** 11 August 2026

**Primary market:** Indonesia
**Platform:** Responsive web application only

---

## 1. Executive Summary

Rangkai transforms a rough, incomplete software idea into an editable, coding-agent-ready **Build Pack**. Instead of asking a fixed batch of generic questions, Rangkai conducts a one-question-at-a-time adaptive interview, maintains a live structured blueprint, detects unresolved decisions and contradictions, and produces implementation artifacts tailored for Codex, Gemini CLI/Antigravity, or Claude Code.

The product is not merely a PRD generator. Its core value is a consistent planning system that connects:

1. Product intent and target user.
2. Product modules, features, and subfeatures.
3. User flows, screens, data, APIs, permissions, and edge cases.
4. Delivery phases, dependencies, and implementation tasks.
5. Agent-specific instruction files and execution order.

Rangkai launches with two plans:

- **Basic:** five hosted Build Packs once per account, unlimited Basic workflow with the user's own Gemini API key, three active saved projects, and complete basic exports.
- **Pro:** 30 hosted Build Packs per month, advanced planning and Build Pack sections, impact-aware editing, version history, and unlimited projects under fair-use controls.

The free product must remain useful. Rangkai must never make users complete an interview and then hold the entire result behind a paywall.

### Product promise

> Ubah ide acak jadi Build Pack yang siap dikerjakan.

### Core differentiation

- Adaptive questions instead of a fixed questionnaire.
- A live, editable blueprint rather than a static generated tree.
- Explicit `confirmed`, `assumed`, and `unresolved` states.
- Human approval before AI-proposed changes propagate.
- One canonical project model rendered into multiple agent adapters.
- Useful free output; Pro monetizes depth, consistency, and revision intelligence.

---

## 2. Product Principles

These principles are product constraints, not optional marketing language.

### 2.1 Align before building

The system must resolve critical ambiguity before producing an implementation plan. This borrows the useful intent of Matt Pocock's `grill-me`—interviewing until the design tree is resolved—and domain modeling that sharpens vocabulary and relationships. Rangkai implements its own product flow rather than presenting those skills as AI models.

### 2.2 One canonical truth

All views and exports originate from the same versioned canonical project state. PRD text, blueprint nodes, data entities, phases, tasks, and agent adapters must not be generated as unrelated documents.

### 2.3 Human-controlled propagation

When an edit affects related sections, AI proposes a structured patch and impact summary. The user can apply all, apply selected changes, or reject them. Rangkai must not silently rewrite confirmed decisions.

### 2.4 Useful before paid

Basic users can finish, view, edit, and export a usable Build Pack. Locked Pro sections are visible as clearly labeled additional depth, not as a ransom screen.

### 2.5 Minimum sufficient complexity

The engineering-style presets are inspired by a spectrum from YAGNI/lean delivery to rigorous spec-driven execution. The default is Balanced. Rangkai should not add architecture, services, or features merely because an AI can describe them.

### 2.6 Explain state changes through motion

Animation must show what changed, where it moved, and why it matters. It must never delay input, hide content, create layout shift, or animate continuously without a semantic reason.

### 2.7 Private by default

Owner API keys remain server-only. User API keys are optional, encrypted, masked, and never logged. Prompt content must not enter product analytics or error metadata.

---

## 3. Users and Jobs to Be Done

### 3.1 Primary persona

**AI coding beginner/intermediate** who can operate Codex, Gemini CLI/Antigravity, or Claude Code but struggles to turn an idea into a bounded, internally consistent project plan.

Typical problems:

- Starts coding before deciding scope.
- Mixes business needs, UI ideas, and tech choices in one prompt.
- Receives plausible but contradictory output from different AI sessions.
- Cannot tell which features are MVP versus later.
- Lacks database relations, edge cases, acceptance criteria, and task dependencies.
- Does not know how to package context for a coding agent.

### 3.2 Secondary persona

**Non-programmer product owner or small-business operator** who needs a concrete plan that can be reviewed with a developer or passed to an AI coding workflow.

### 3.3 Later persona

**Experienced developer** who needs brownfield feature planning, impact analysis, or audit/refactor modes. Existing-repository workflows are not part of the MVP.

### 3.4 Primary job

> When I have a rough software idea, help me turn it into a coherent, scoped, implementation-ready Build Pack so that my coding agent can build the right thing without repeatedly guessing my intent.

---

## 4. MVP Scope

### 4.1 Included

- Responsive marketing site and authenticated web app.
- Google OAuth and passwordless email login.
- Idea input before login; authentication before the first AI call.
- New-project planning from a rough idea.
- Supported project subtypes:
  - SaaS/web application.
  - Dashboard/internal tool.
  - E-commerce/POS.
  - Landing page/company profile.
  - Community/content platform.
  - Custom.
- Text idea plus limited transient attachments:
  - PNG, JPEG, and WebP images.
  - `.md` and `.txt` files.
- One-question-at-a-time adaptive planning.
- Split-screen builder on desktop.
- `Questions | Blueprint` tabs on narrow screens.
- Editable product hierarchy: Product → Module → Feature → Subfeature.
- Phase, priority, dependency, and decision-state metadata.
- AI impact proposals requiring user approval.
- Basic and Pro Build Packs.
- Markdown and ZIP export.
- Codex, Gemini CLI/Antigravity, and Claude Code adapters.
- Hosted Gemini usage plus Gemini BYOK.
- Fixed-term Pro access via Midtrans with manual renewal.
- Light editorial landing and dark builder workspace.

### 4.2 Explicit non-goals

- Generating application source code.
- Direct GitHub repository creation, commits, or pull requests.
- Existing repository analysis, add-feature, bug, audit, or refactor modes.
- Native mobile applications.
- PWA installability, service worker, offline cache, or push notifications.
- Freeform whiteboard/canvas editing.
- Multi-user real-time collaboration.
- OpenAI, Anthropic, or OpenRouter BYOK.
- URL crawling or website import.
- GitHub repository, PDF, DOCX, or Figma import.
- Automatic recurring billing at launch.
- Community, coaching, marketplace, or template-selling features.
- Cursor adapter at launch.

---

## 5. Packaging and Entitlements

### 5.1 Price

- **Basic:** Rp0.
- **Pro monthly:** Rp149.000 for 30 days.
- **Pro quarterly:** Rp399.000 for 90 days.
- Renewal is manual at launch.

### 5.2 Feature matrix

| Area | Basic | Pro |
| --- | --- | --- |
| Hosted usage | 5 successful Build Packs once per account | 30 successful Build Packs per entitlement month |
| Gemini BYOK | Unlimited Basic workflow | Unlimited Basic and Pro workflow |
| Saved projects | 3 active projects | Unlimited under fair-use controls |
| Planning | Adaptive Standard | Quick, Standard, and Deep Grill |
| Engineering style | Balanced default | Lean, Balanced, and Rigorous |
| Blueprint | Editable hierarchy and deterministic dependency warnings | Editable hierarchy, AI impact proposal, and structured diff |
| Basic Build Pack | Included | Included |
| Advanced Build Pack | Locked previews | Included |
| Hosted refinements | 5 per successful Build Pack | 5 per successful Build Pack |
| BYOK refinements | Not artificially limited | Not artificially limited |
| Version history | Latest state only | Version history, compare, and restore |
| Export adapters | Codex, Gemini CLI/Antigravity, Claude Code | Same |

### 5.3 Definition of one hosted generation

One hosted generation is consumed only when a new Build Pack completes successfully.

It includes:

- Idea analysis.
- Adaptive questions.
- Blueprint construction.
- Final Build Pack generation.
- Up to five AI refinements for that project/version line.
- Any number of manual edits.
- Any number of adapter exports.

It does not consume a credit when:

- The user abandons before final generation.
- A request fails or times out.
- The user edits manually.
- The user downloads another format.
- A retry reuses the same idempotency key after an uncertain network result.

### 5.4 Entitlement order

When generating, the user explicitly sees the selected funding source:

1. **Hosted** — consumes a Basic or Pro hosted generation.
2. **My Gemini key** — consumes no hosted generation.

Rangkai must never silently fall back from BYOK to the owner's hosted key.

### 5.5 Credit lifecycle

- A Basic account receives five hosted Build Pack credits once. Credits do not reset, roll over, or return when a project is archived or deleted.
- A Pro entitlement is divided into consecutive 30-day usage slices. Each slice grants 30 hosted Build Pack credits and unused credits expire at the end of that slice.
- A 30-day purchase contains one usage slice. A 90-day purchase contains three consecutive usage slices, for a maximum of 90 hosted Build Packs across the entitlement when every slice is fully used.
- Manual renewal extends access from the applicable entitlement boundary; it must not duplicate the currently active slice or accidentally reset consumed credits.
- BYOK usage is independent of hosted credit lifecycle.
- Any support adjustment to credits must create an auditable `credit_adjustment` ledger entry with actor, reason, and timestamp.

---

## 6. Information Architecture

### 6.1 Public routes

| Route | Purpose |
| --- | --- |
| `/` | Light editorial landing, product explanation, idea input, example blueprint, pricing CTA |
| `/pricing` | Basic–Pro comparison and fixed-term checkout |
| `/login` | Google and email passwordless authentication |
| `/auth/callback` | Authentication completion |
| `/privacy` | Privacy, model data-use disclosure, BYOK handling |
| `/terms` | Terms, usage limits, billing and refund conditions |

### 6.2 Authenticated routes

| Route | Purpose |
| --- | --- |
| `/app` | Project dashboard, usage, new-project CTA |
| `/app/new` | Idea confirmation, subtype detection, planning customization |
| `/app/project/:id/builder` | Adaptive question + live blueprint workspace |
| `/app/project/:id/pack` | Build Pack reader/editor and locked-section previews |
| `/app/project/:id/export` | Language, adapter, and download options |
| `/app/settings/ai` | Hosted/BYOK status, encrypted key management, validation |
| `/app/settings/account` | Profile, linked identities, data deletion |
| `/app/billing` | Plan, entitlement period, usage, purchase/renewal history |

### 6.3 No custom admin UI in the first implementation slice

Operational controls should initially use provider dashboards and protected database operations. The data model must still support:

- Global hosted-generation kill switch.
- User suspension.
- Manual credit correction with audit trail.
- Payment reconciliation.
- Model routing overrides.

A custom admin console is only justified after recurring operational work is demonstrated.

---

## 7. Primary User Flows

### 7.1 Visitor to first Build Pack

```mermaid
flowchart TD
    A["Write rough idea on landing"] --> B["Press Start planning"]
    B --> C["Google or email passwordless login"]
    C --> D["Confirm idea and attachments"]
    D --> E["Adaptive one-question interview"]
    E --> F["Review live editable blueprint"]
    F --> G["Generate Build Pack"]
    G --> H["View, refine, and export"]
```

Requirements:

- The landing idea remains available after authentication redirect.
- No AI request occurs before a verified session exists.
- Before final generation, the UI displays funding source and remaining hosted credits.
- A hosted credit is committed only after a valid Build Pack is persisted.

### 7.2 Adaptive interview loop

```mermaid
stateDiagram-v2
    [*] --> NormalizeIdea
    NormalizeIdea --> AskQuestion
    AskQuestion --> ApplyAnswer
    ApplyAnswer --> EvaluateGaps
    EvaluateGaps --> AskQuestion: critical gaps remain
    EvaluateGaps --> ReviewBlueprint: ready or user stops
    ReviewBlueprint --> AskQuestion: unresolved decision selected
    ReviewBlueprint --> Finalize: user confirms
    Finalize --> [*]
```

### 7.3 Structured edit and impact proposal

1. User renames, adds, deletes, moves, or rephases a node.
2. Client applies the direct edit optimistically to a draft state.
3. Dependency engine identifies deterministic impacts.
4. Pro workflow may request an AI impact proposal.
5. UI displays affected sections and before/after diff.
6. User applies all, selected patches, or none.
7. Accepted patches create one atomic project revision.

### 7.4 Pro purchase and renewal

1. Authenticated user selects 30-day or 90-day access.
2. Server creates a Midtrans transaction with an idempotent merchant order ID.
3. Client opens Midtrans Snap.
4. Redirect pages show pending state only.
5. Server validates Midtrans webhook signature and transaction status.
6. Successful settlement activates or extends entitlement.
7. Renewal extends from `max(now, current_period_end)` so remaining days are not lost.

---

## 8. Builder Experience

### 8.1 Desktop layout

- Left pane: one current question, rationale, recommended answer, answer controls, skip/defer action, and progress signal.
- Right pane: live graph blueprint with pan, zoom, fit-to-view, outline, filters, and selected-node inspector.
- Top bar: project name, saved status, planning mode, funding source, and exit.
- Bottom/side action: `Review & generate` becomes available when readiness reaches the minimum threshold, while unresolved items remain visible.

### 8.2 Narrow-screen layout

- Two persistent tabs: `Pertanyaan` and `Blueprint`.
- Answering a question shows a short node-change summary before remaining on the question tab.
- User can switch tabs without losing focus or draft input.
- Blueprint provides an accessible hierarchical list as the default narrow-screen representation; graph view remains optional.

### 8.3 Blueprint hierarchy

```mermaid
flowchart LR
    A["Product"] --> B["Module"]
    B --> C["Feature"]
    C --> D["Subfeature"]
```

Each node contains:

- Stable UUID.
- Human-readable title.
- Optional description.
- Type: `product`, `module`, `feature`, `subfeature`.
- Decision state: `confirmed`, `assumed`, `unresolved`.
- Priority: `must`, `should`, `could`, `wont_now`.
- Delivery phase.
- Parent ID.
- Dependency IDs.
- Source answer IDs.
- Basic/Pro visibility classification.
- Created and updated timestamps.

### 8.4 Allowed MVP edits

- Rename node.
- Edit description.
- Add or remove module/feature/subfeature.
- Move within valid hierarchy.
- Change priority.
- Change delivery phase.
- Add/remove dependency.
- Confirm or reopen an assumption.
- Ask AI to explain a node.
- Pro: propose impacted changes.

Not allowed in MVP:

- Arbitrary drawing.
- Node shapes unrelated to the canonical model.
- User-authored edge semantics beyond parent/dependency.
- Multiple independent roots.

---

## 9. Adaptive Planning Engine

### 9.1 Planning axes

These axes are separate in the model even when hidden behind an Adaptive default.

| Axis | Values | Basic | Pro |
| --- | --- | --- | --- |
| Depth | Quick, Standard, Deep | Standard | All |
| Engineering style | Lean, Balanced, Rigorous | Balanced | All |
| Project subtype | Six launch types | All | All |
| Output language | Indonesian, English | All | All |
| Funding source | Hosted, Gemini BYOK | According to quota/key | According to quota/key |

### 9.2 Question-selection contract

The model must return structured output, not arbitrary chat text:

```json
{
  "readiness": 0.64,
  "criticalGaps": ["primary_user", "first_success_action"],
  "contradictions": [],
  "nextQuestion": {
    "id": "q_first_success",
    "topic": "first_success_action",
    "prompt": "Apa satu hal yang harus berhasil dilakukan pengguna saat pertama membuka aplikasi?",
    "whyItMatters": "Menentukan alur utama dan batas MVP.",
    "answerType": "single_select_with_other",
    "options": [
      {"id": "sale", "label": "Mencatat penjualan pertama", "recommended": true},
      {"id": "stock", "label": "Melihat stok barang"},
      {"id": "report", "label": "Melihat ringkasan hari ini"}
    ]
  },
  "blueprintPatch": []
}
```

### 9.3 Question policy

- Ask exactly one primary question at a time.
- Every question must resolve a named gap or contradiction.
- Recommendations must include a short reason.
- Do not ask for technical preferences before the product problem and critical user flow are understood.
- Do not repeat a resolved question using different wording.
- If the user says “AI pilih,” record the result as `assumed`, not `confirmed`.
- Skipped decisions remain `unresolved` and appear in the readiness summary.
- Stop when critical branches are resolved, not when a hardcoded question count is reached.
- Basic Standard uses a bounded budget; if the budget ends, unresolved items remain explicit rather than fabricated.

### 9.4 Readiness model

Readiness is a transparent internal score built from weighted dimensions:

- Problem and target user.
- First successful outcome.
- Core user journey.
- MVP scope and exclusions.
- Domain entities and terminology.
- Permissions and sensitive data.
- Critical business rules.
- Delivery constraints.

Readiness does not claim that a project is risk-free. It only indicates whether the Build Pack can be generated without silently inventing critical decisions.

### 9.5 Engineering-style behavior

- **Lean:** challenge nonessential features, minimize dependencies, prefer native/platform capabilities, and explicitly mark later ideas as out of scope.
- **Balanced:** sufficient architecture for maintainability and deployment without speculative abstraction.
- **Rigorous:** deeper nonfunctional requirements, ADRs, failure modes, testing strategy, security boundaries, and operational concerns.

The labels shown to users are Rangkai concepts. Documentation may credit methodological inspiration, but the UI must not imply formal affiliation with Ponytail, Superpowers, Spec Kit, or OpenSpec.

---

## 10. Canonical Build Pack

### 10.1 Canonical representation

The source of truth is versioned structured JSON validated with Zod. Markdown is a renderer output, never the primary stored representation.

Top-level shape:

```json
{
  "meta": {},
  "brief": {},
  "users": [],
  "glossary": [],
  "scope": {},
  "blueprint": {"nodes": [], "dependencies": []},
  "journeys": [],
  "screens": [],
  "dataModel": {"entities": [], "relationships": []},
  "apiContracts": [],
  "permissions": [],
  "businessRules": [],
  "edgeCases": [],
  "nonFunctionalRequirements": [],
  "architectureDecisions": [],
  "delivery": {"phases": [], "tasks": []},
  "testing": {},
  "deployment": {},
  "observability": {},
  "decisionRegister": [],
  "unresolved": []
}
```

### 10.2 Basic Build Pack sections

- Product brief.
- Problem and target user.
- Proposed solution.
- First-success action.
- MVP scope and explicit exclusions.
- Product → Module → Feature → Subfeature blueprint.
- Recommended tech stack with short rationale.
- Basic entity list and relationships.
- Delivery phases.
- Ordered task list.
- Basic acceptance criteria.
- Assumptions and unresolved decisions.
- Universal project instructions.
- All three agent adapters.

### 10.3 Pro sections

- Detailed PRD.
- Domain glossary.
- User journeys.
- Screen map and per-screen behavior.
- Database schema and ERD-ready relationships.
- API contracts.
- Roles and permissions matrix.
- Business rules and edge cases.
- Security and privacy requirements.
- Nonfunctional requirements.
- Testing strategy and critical scenarios.
- Deployment and environment plan.
- Observability plan.
- Architecture Decision Records.
- Task dependencies and readiness checks.
- AI impact proposals and versioned diffs.

### 10.4 Traceability requirements

Every implementation task must reference at least one source feature or requirement. Advanced validation must detect:

- Feature with no task.
- Task with no source requirement.
- Screen using an undefined entity.
- API using an undefined permission.
- Dependency cycle.
- Confirmed decisions contradicted by generated text.
- MVP item scheduled only in a later phase.

---

## 11. Agent Adapters

Adapters transform the same canonical Build Pack. They do not call the planning model again.

### 11.1 Common ZIP structure

```text
rangkai-build-pack/
├── README.md
├── product/
│   ├── product-brief.md
│   ├── prd.md
│   ├── glossary.md
│   └── decisions.md
├── design/
│   ├── user-flows.md
│   └── screens.md
├── engineering/
│   ├── architecture.md
│   ├── data-model.md
│   ├── api-contracts.md
│   ├── security.md
│   └── testing.md
├── delivery/
│   ├── phases.md
│   ├── tasks.md
│   └── progress.md
└── agent/
    └── adapter-specific-files
```

Locked Pro sections are omitted from Basic ZIPs, not exported as empty fake documents.

### 11.2 Codex adapter

- Root `AGENTS.md` with project principles, scope boundaries, verification rules, and document map.
- `delivery/tasks.md` with dependency order and acceptance checks.
- Prompts should tell Codex to inspect the repository before implementation and preserve existing work.

### 11.3 Gemini CLI/Antigravity adapter

- Root `GEMINI.md` with the same canonical project constraints.
- Agent-oriented execution sequence and file references.
- No dependency on proprietary Rangkai runtime after export.

### 11.4 Claude Code adapter

- Root `CLAUDE.md` with scope, working rules, project glossary, and verification expectations.
- Optional skill recommendations are plain suggestions; exported files must work without installing third-party skills.

### 11.5 Adapter invariants

- No adapter may change scope or invent requirements.
- Each exported requirement/task keeps its canonical ID.
- Adapter renderers are deterministic and unit-tested.
- Export is available to Basic and Pro.

---

## 12. Technical Architecture

### 12.1 Selected stack

| Layer | Choice | Rationale |
| --- | --- | --- |
| Frontend | React + TypeScript + Vite | Mature, fast, straightforward static-first delivery |
| Styling | Tailwind CSS + shadcn/ui primitives | Fast custom design without a paid component framework |
| Product motion | Motion for React | MIT, React-native ergonomics, layout/gesture/exit animation |
| Complex timelines | GSAP, narrowly scoped | Useful for graph choreography and SVG timelines; not the default for every component |
| Icons | Lucide React with Motion wrappers | Consistent open icon system; animated states without another icon runtime |
| Graph | React Flow + Dagre | MIT node UI, pan/zoom/selection, simple tree auto-layout |
| API | Hono on Cloudflare Workers | Small Web-Standards API layer that fits the selected runtime |
| Database/Auth | Supabase Postgres + Auth + RLS | Google OAuth, email passwordless, Postgres, row-level authorization |
| File handling | Transient request processing | MVP attachments are not permanently stored by default |
| AI | Gemini provider adapter | Hosted owner key and encrypted Gemini BYOK |
| Validation | Zod | Shared runtime schemas across client, API, and AI structured output |
| Payment | Midtrans Snap + webhook | Indonesian payment methods and fixed-term access |
| Tests | Vitest, Testing Library, Playwright | Unit, component, and browser coverage |
| Package manager | pnpm | Deterministic, efficient workspace management |

### 12.2 Hosting correction

Earlier exploration considered Cloudflare Pages. Current guidance for a new full-stack Hono project points to **Cloudflare Workers + Vite** as the successor path. Rangkai therefore uses one Worker deployment with static assets and API routes. The landing and application shell remain static-first; AI, webhook, and authenticated API routes execute in the Worker.

### 12.3 System topology

```mermaid
flowchart TD
    A["Browser: React application"] --> B["Cloudflare Worker: Hono API"]
    B --> C["Supabase Auth and Postgres"]
    B --> D["Gemini API"]
    B --> E["Midtrans API"]
    E --> B
    B --> F["Static Build Pack renderer"]
```

### 12.4 Frontend modules

- `marketing`: light landing, examples, pricing.
- `auth`: login modal, callback, preserved landing idea.
- `dashboard`: projects, usage, entitlement.
- `builder`: interview, draft answer state, live blueprint.
- `blueprint`: graph, outline, node inspector, diffs.
- `build-pack`: section navigation, editing, locks, traceability.
- `export`: renderer choice and ZIP creation.
- `settings`: API key, account, billing.
- `shared`: design system, motion tokens, schemas, API client.

### 12.5 Backend modules

- `auth`: Supabase JWT verification and user context.
- `projects`: CRUD, active-project limits, revision control.
- `planning`: session state, question orchestration, readiness.
- `ai`: provider interface, model routing, structured generation, key validation.
- `usage`: reservations, commits, refunds, refinements, idempotency.
- `keys`: BYOK encryption, decryption, rotation, deletion.
- `pack`: canonical validation, generation, deterministic renderers.
- `payments`: Midtrans order creation, webhook validation, entitlements.
- `abuse`: per-user/IP limits, concurrency, global circuit breaker.
- `ops`: structured metadata logs and health endpoints.

### 12.6 Provider abstraction

```ts
interface PlanningProvider {
  validateCredential(input: ProviderCredential): Promise<CredentialStatus>
  generateStructured<T>(input: StructuredGenerationInput<T>): Promise<T>
  streamStructured<T>(input: StructuredGenerationInput<T>): AsyncIterable<Partial<T>>
}
```

Only `GeminiPlanningProvider` is implemented at launch. Core planning code must depend on the interface, not Gemini-specific response objects.

### 12.7 Capability-based model routing

Core code uses aliases rather than permanent model names:

- `fast`: classification, extraction, title generation, simple patching.
- `balanced`: next-question selection and blueprint updates.
- `deep`: final Build Pack, contradiction resolution, and Pro impact analysis.

Environment configuration maps aliases to current Gemini model IDs. This allows cost or model changes without migrating project records. Every AI run records the alias, resolved model ID, token usage, latency, result status, and prompt version—never the user's raw secret.

---

## 13. Data Model

### 13.1 Core entities

```mermaid
erDiagram
    USERS ||--o{ PROJECTS : owns
    PROJECTS ||--o{ PROJECT_REVISIONS : has
    PROJECTS ||--o{ PLANNING_SESSIONS : has
    PLANNING_SESSIONS ||--o{ ANSWERS : contains
    USERS ||--o{ AI_CREDENTIALS : stores
    USERS ||--o{ USAGE_LEDGER : consumes
    USERS ||--o{ ENTITLEMENTS : receives
    ENTITLEMENTS ||--o{ PAYMENTS : funded_by
```

### 13.2 Tables

#### `profiles`

- `user_id uuid primary key` → `auth.users.id`.
- `display_name text`.
- `avatar_url text nullable`.
- `locale text default 'id'`.
- `status text`: `active`, `suspended`, `deleted`.
- `created_at`, `updated_at`.

#### `projects`

- `id uuid primary key`.
- `owner_id uuid`.
- `name text`.
- `slug text` scoped to owner.
- `subtype text`.
- `status text`: `draft`, `planning`, `ready`, `archived`.
- `planning_depth text`.
- `engineering_style text`.
- `output_language text`.
- `current_revision_id uuid nullable`.
- `created_at`, `updated_at`, `archived_at nullable`.

Active Basic limit counts non-archived projects. Deleting a project should use a recoverable soft-delete window before permanent cleanup.

#### `project_revisions`

- `id uuid primary key`.
- `project_id uuid`.
- `revision_number integer`.
- `canonical_pack jsonb` validated by application schema.
- `change_summary jsonb`.
- `source text`: `generation`, `manual_edit`, `impact_patch`, `restore`.
- `parent_revision_id uuid nullable`.
- `created_by uuid`.
- `created_at`.

Basic retains only the current revision plus operational rollback long enough to recover failed writes. Pro exposes version history.

#### `planning_sessions`

- `id uuid primary key`.
- `project_id uuid`.
- `status text`: `active`, `ready`, `finalizing`, `completed`, `abandoned`, `failed`.
- `idea_text text`.
- `normalized_context jsonb`.
- `readiness jsonb`.
- `question_budget integer`.
- `questions_asked integer`.
- `funding_source text`: `hosted`, `byok`.
- `credential_id uuid nullable`.
- `created_at`, `updated_at`, `completed_at nullable`.

#### `answers`

- `id uuid primary key`.
- `planning_session_id uuid`.
- `question_id text`.
- `question_snapshot jsonb`.
- `answer jsonb`.
- `decision_state text`.
- `created_at`, `updated_at`.

#### `ai_credentials`

- `id uuid primary key`.
- `user_id uuid`.
- `provider text` fixed to `gemini` at launch.
- `ciphertext text`.
- `iv text`.
- `auth_tag text` if runtime API exposes it separately.
- `key_version integer`.
- `last_four text`.
- `validation_status text`.
- `validated_at nullable`.
- `created_at`, `updated_at`.

Never store the plaintext credential or return it through an API.

#### `usage_ledger`

- `id uuid primary key`.
- `user_id uuid`.
- `project_id uuid nullable`.
- `planning_session_id uuid nullable`.
- `period_key text`: `lifetime_basic` or entitlement-period ID.
- `kind text`: `pack`, `refinement`, `credit_adjustment`.
- `status text`: `reserved`, `committed`, `released`.
- `amount integer`.
- `idempotency_key text unique`.
- `metadata jsonb` without prompt content.
- `created_at`, `updated_at`.

#### `entitlements`

- `id uuid primary key`.
- `user_id uuid`.
- `plan text`: `pro`.
- `status text`: `pending`, `active`, `expired`, `revoked`.
- `starts_at`, `ends_at`.
- `hosted_pack_limit integer default 30` per 30-day entitlement slice.
- `source_payment_id uuid`.
- `created_at`, `updated_at`.

#### `payments`

- `id uuid primary key`.
- `user_id uuid`.
- `merchant_order_id text unique`.
- `midtrans_transaction_id text nullable`.
- `duration_days integer`: 30 or 90.
- `amount_idr integer`.
- `status text`.
- `raw_status_code text nullable`.
- `settled_at nullable`.
- `created_at`, `updated_at`.

Raw webhook bodies should not be retained indefinitely. Store the minimum fields needed for reconciliation and an integrity hash if required.

### 13.3 Authorization

All user-owned tables require Row Level Security:

- User can select/update only rows where `owner_id`/`user_id = auth.uid()`.
- Payment and usage mutations occur through server-side service-role operations, never direct client writes.
- AI credential ciphertext is not selectable from client sessions.
- Project revision inserts go through validated server endpoints.

---

## 14. API Contracts

All endpoints are versioned under `/api/v1`, authenticated unless explicitly public, validated with Zod, and return a stable error envelope.

```json
{
  "error": {
    "code": "PROJECT_LIMIT_REACHED",
    "message": "Akun Basic dapat menyimpan maksimal 3 project aktif.",
    "requestId": "req_...",
    "details": {}
  }
}
```

### 14.1 Project endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/projects` | List user projects and active count |
| `POST` | `/projects` | Create draft project after limit check |
| `GET` | `/projects/:id` | Read project and current canonical state |
| `PATCH` | `/projects/:id` | Update allowed metadata |
| `DELETE` | `/projects/:id` | Soft-delete project |
| `POST` | `/projects/:id/restore` | Restore during retention window |

### 14.2 Planning endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/projects/:id/planning-sessions` | Start session and normalize idea |
| `GET` | `/planning-sessions/:id` | Resume session |
| `POST` | `/planning-sessions/:id/answers` | Save answer and request next state |
| `POST` | `/planning-sessions/:id/review` | Calculate readiness and unresolved list |
| `POST` | `/planning-sessions/:id/finalize` | Idempotently reserve, generate, validate, persist, and commit usage |

### 14.3 Blueprint endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `PATCH` | `/projects/:id/blueprint` | Apply validated manual patch |
| `POST` | `/projects/:id/impact-proposals` | Pro: generate impacted patch proposal |
| `POST` | `/projects/:id/impact-proposals/:proposalId/apply` | Atomically apply selected patch operations |

Patch operations use a constrained contract such as `addNode`, `updateNode`, `moveNode`, `removeNode`, `addDependency`, and `removeDependency`. The API must not accept arbitrary JSON Patch paths into protected metadata.

### 14.4 Build Pack endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/projects/:id/pack` | Read entitled sections and lock metadata |
| `POST` | `/projects/:id/refinements` | Use one hosted refinement or BYOK |
| `GET` | `/projects/:id/revisions` | Pro revision list |
| `GET` | `/projects/:id/revisions/:revisionId/diff` | Pro canonical diff |
| `POST` | `/projects/:id/revisions/:revisionId/restore` | Pro restore as a new revision |
| `POST` | `/projects/:id/exports` | Deterministically render Markdown/ZIP and adapter files |

### 14.5 Credential endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/settings/ai-credentials` | Provider, last four, validation status only |
| `POST` | `/settings/ai-credentials/gemini/validate` | Validate transient key without saving |
| `PUT` | `/settings/ai-credentials/gemini` | Encrypt and replace saved key |
| `DELETE` | `/settings/ai-credentials/gemini` | Delete saved key |

### 14.6 Billing endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/billing/checkout` | Create Midtrans fixed-term transaction |
| `GET` | `/billing/status` | Current entitlement and payment history |
| `POST` | `/webhooks/midtrans` | Verify and process Midtrans notification |

---

## 15. AI Execution and Usage Accounting

### 15.1 Finalization transaction

1. Validate authenticated user, project ownership, and session readiness.
2. Validate funding source.
3. For hosted generation, atomically reserve one pack using a unique idempotency key.
4. Acquire a per-user generation lock.
5. Run model routing with strict token and time budgets.
6. Validate structured output against the canonical schema.
7. Run deterministic consistency checks.
8. Persist new project revision.
9. Mark session complete.
10. Commit usage reservation.
11. Release lock.

On any failure before persistence, release the reservation. If persistence succeeds but the client disconnects, a retry with the same idempotency key returns the existing result and does not consume another credit.

### 15.2 Refinements

A hosted refinement modifies a bounded section or approved impact set, not the entire pack by default. Each successful hosted Build Pack has five committed refinement slots.

Refinement operations:

- Rewrite selected section with explicit instruction.
- Resolve one unresolved decision through additional grilling.
- Generate one impact proposal for Pro workflow.
- Reconcile a detected contradiction.

Failed or rejected proposals do not commit a refinement until a valid result is returned. Product telemetry must monitor whether this policy becomes economically unsafe.

### 15.3 Concurrency and circuit breakers

- Maximum one active AI generation per user.
- Bounded global concurrency by model alias.
- Per-user and per-IP request limits.
- Daily hosted spend/token ceiling.
- Global hosted-generation kill switch.
- Model-specific timeout and fallback only within the same funding source.
- No fallback from BYOK to hosted owner credentials.

---

## 16. Security, Privacy, and Abuse Controls

### 16.1 Owner Gemini credential

- Stored only as a server runtime secret.
- Never included in frontend bundles, HTML, logs, or database rows.
- Rotatable without deployment where supported.
- Scoped to a dedicated Google Cloud project.
- Protected by global and per-user usage controls.

### 16.2 User Gemini credential

- Saving is optional.
- Validate before storage.
- Encrypt with AES-GCM using Web Crypto.
- Generate a unique IV per encryption.
- Bind ciphertext to user ID and provider using authenticated additional data.
- Keep the master encryption key outside Postgres as a server secret.
- Include key version for rotation.
- Return only provider, validation state, and last four characters.
- Never log request headers or bodies containing credentials.
- Support delete and replacement.
- Decrypt only for the duration of an authorized server request.

### 16.3 Authentication and trial abuse

- Google OAuth plus email OTP/magic link.
- Require verified email.
- Link verified identities with the same email to one user.
- Five Basic hosted packs are lifetime per canonical user, not per identity provider.
- CAPTCHA/risk challenge before the first hosted finalization and on suspicious activity.
- Rate-limit login, OTP requests, idea normalization, and finalization separately.
- Do not use invasive fingerprinting as the primary identity mechanism.

### 16.4 Attachment policy

Launch constants:

- Maximum three attachments per planning session.
- Maximum 5 MiB per image.
- Maximum 1 MiB per text/Markdown file.
- Maximum 12 MiB total request payload.
- MIME sniffing and extension allowlist.
- Strip image metadata before model submission where practical.
- Process transiently; do not persist by default.
- Reject archives, executable content, SVG, PDF, DOCX, and URLs.

### 16.5 Prompt and analytics privacy

- Analytics events use project/session IDs and coarse product metadata only.
- No idea text, answers, Build Pack text, attachment content, or API keys in analytics.
- Error reports redact request bodies and sensitive headers.
- AI run records may store token counts, latency, model alias/ID, status, prompt version, and error category.

### 16.6 Gemini data-use disclosure

Google's current Gemini API pricing documentation states that free-tier content may be used to improve Google products, while paid-tier handling differs. Rangkai must show a plain-language warning before hosted Basic use and explain that BYOK privacy depends on the user's own Gemini project/tier.

Required Basic warning:

> Jangan masukkan password, API key, data pribadi sensitif, atau source code rahasia. Hosted Basic dapat diproses menggunakan layanan AI free tier dengan kebijakan data penyedia terkait.

The final Privacy Policy must link to the current provider policy rather than copying a time-sensitive promise into permanent legal text.

### 16.7 Payment security

- Never activate Pro from client redirect parameters.
- Validate Midtrans webhook signature and merchant order ownership.
- Process webhooks idempotently.
- Compare expected amount and currency.
- Maintain an append-only entitlement/payment audit trail.
- Restrict webhook endpoint by validation, not IP assumptions alone.

---

## 17. Visual and Motion System

### 17.1 Visual direction

**Landing:** light editorial, generous whitespace, strong typography, compact interactive blueprint demonstrations, and clear evidence of output.
**Builder:** dark workspace with layered graphite surfaces, off-white text, electric mint primary accent, violet secondary accent, and restrained coral for warnings/decisions.

The transition from landing to builder should feel like entering a focused workspace, not switching to a different brand.

### 17.2 Motion stack

- Motion for React handles page transitions, layout shifts, panel changes, tabs, dialogs, selection, hover/press, and most node transitions.
- GSAP is loaded only for justified graph choreography, SVG edge sequences, or complex landing timelines.
- Lucide icons are animated through Motion wrappers for semantic states such as validating, confirmed, unresolved, exporting, and paid.
- Anime.js is not installed at MVP because it overlaps with Motion/GSAP without a defined missing capability.

### 17.3 Duration tokens

| Token | Duration | Use |
| --- | --- | --- |
| `instant` | 120 ms | Press feedback, icon state |
| `quick` | 200 ms | Tooltip, small reveal, selection |
| `normal` | 320 ms | Panel, question, node update |
| `emphasis` | 560 ms | Blueprint branch creation, route transition |

### 17.4 Semantic animations

- Answer accepted → question exits, affected blueprint nodes pulse once, next question enters.
- New branch → parent edge draws, child node resolves from placeholder to content.
- Assumption confirmed → dashed/amber state becomes solid/mint.
- Impact proposal → affected nodes outline, diff panel slides in, no underlying mutation yet.
- Patch applied → selected nodes reposition using layout animation.
- Build Pack generation → progressive section readiness, not a fake percentage timer.
- Plan upgrade → locked advanced sections expand only after entitlement confirmation.

### 17.5 Performance and accessibility

- Respect `prefers-reduced-motion` and provide equivalent instant state changes.
- Prefer transform and opacity.
- Avoid continuous background motion inside the builder.
- Virtualize long outlines and Build Pack sections.
- Re-layout graph in a worker or chunked idle task if node count becomes expensive.
- Keep input responsive while animations run.
- Provide graph information in an accessible tree/list; canvas is not the only interface.

---

## 18. Responsive and Accessibility Requirements

- Support 360 px through large desktop widths.
- No horizontal page scroll outside the blueprint viewport.
- All question controls operable by keyboard.
- Visible focus states on light and dark surfaces.
- Color never acts as the only signal for confirmed/assumed/unresolved.
- Minimum target size 44×44 CSS pixels for primary controls.
- Dialog focus trapping and restoration.
- Screen-reader announcements for saved answer, generation state, applied patch, and errors.
- Accessible outline alternative for graph nodes and dependencies.
- Builder tabs preserve scroll and input state.
- Minimum WCAG AA contrast for body text and interactive states.

---

## 19. Reliability and Error Handling

### 19.1 User-visible failure classes

- `RATE_LIMITED`: explain retry time and preserve work.
- `PROVIDER_UNAVAILABLE`: preserve session and offer retry/BYOK if configured.
- `INVALID_BYOK`: show provider-safe validation message without echoing key.
- `STRUCTURED_OUTPUT_INVALID`: automatic bounded repair, then safe failure.
- `HOSTED_QUOTA_EXHAUSTED`: offer BYOK or Pro without hiding existing results.
- `PROJECT_LIMIT_REACHED`: offer export/archive/delete flow.
- `PAYMENT_PENDING`: do not activate early; provide refresh/status.
- `ENTITLEMENT_EXPIRED`: retain data and Basic access; lock Pro mutations.
- `CONFLICT`: current project revision changed; show refresh/diff instead of overwriting.

### 19.2 Autosave

- Debounced manual edits.
- Immediate save for accepted answer and applied patch.
- Optimistic UI with revision version guard.
- Draft text stored locally until successfully acknowledged.
- Visible `Saving`, `Saved`, and `Offline/error` states.

Rangkai is not a PWA and does not promise offline operation. Local draft protection is a resilience measure, not offline support.

---

## 20. Observability and Product Analytics

### 20.1 Technical metrics

- Request rate, error rate, and latency by endpoint.
- AI latency, token count, status, and model alias.
- Structured-output repair rate.
- Credit reservation/commit/release mismatch.
- Midtrans webhook delay and failure.
- Build Pack render failures.
- BYOK validation failures by category.
- Cloudflare CPU and request-limit pressure.

### 20.2 Product funnel

- Landing idea entered.
- Login started/completed.
- Planning session started.
- First question answered.
- Session review reached.
- Build Pack successfully generated.
- Export completed by adapter.
- Hosted trial exhausted.
- BYOK connected.
- Checkout started/settled.
- Pro advanced feature used.

No analytics event contains user prompt or generated content.

### 20.3 Quality metrics

- Average unresolved critical decisions at finalization.
- Contradictions detected before and after final generation.
- Feature-to-task traceability percentage.
- User edits immediately after generation.
- Refinement acceptance/rejection rate.
- Export-to-implementation self-reported success during beta.

---

## 21. Testing and AI Evaluation Strategy

### 21.1 Deterministic tests

- Zod schemas for every API and canonical object.
- Blueprint hierarchy invariants.
- Dependency-cycle detection.
- Basic/Pro entitlement matrix.
- Lifetime and monthly usage accounting.
- Idempotent finalization and webhook processing.
- Key encryption/decryption/rotation.
- RLS policies.
- Adapter deterministic snapshots.
- ZIP structure and canonical IDs.
- Reduced-motion behavior.
- Responsive builder tab persistence.

### 21.2 Browser tests

- Visitor idea → login → restored idea.
- Google and email passwordless paths.
- Hosted Basic successful Build Pack.
- Hosted failure does not consume a credit.
- BYOK generation consumes no hosted credit.
- Fourth active Basic project is blocked with recovery actions.
- Basic can view/export complete Basic pack.
- Locked Pro previews do not leak protected content through API responses.
- Pro checkout is activated only by verified webhook.
- Impact proposal changes nothing until approval.
- Revision restore creates a new revision.

### 21.3 AI golden fixtures

Maintain reviewed fixtures for each launch subtype:

1. Simple SaaS habit tracker.
2. Internal approval dashboard.
3. UMKM POS and inventory.
4. Company profile/lead landing page.
5. Community/content platform.
6. Ambiguous custom application.

Each fixture contains:

- Rough initial idea.
- Expected critical questions.
- Forbidden premature assumptions.
- Minimum blueprint nodes.
- Expected unresolved items if skipped.
- Canonical schema assertions.
- Traceability checks.

Prompt/model changes run against these fixtures before release. Exact prose does not need to match; structural and decision-quality invariants do.

---

## 22. Delivery Plan

### Phase 0 — Contracts and design foundations

- Canonical Zod schemas.
- Domain glossary and state machine.
- Basic/Pro entitlement constants.
- API error contract.
- Design tokens and light/dark foundations.
- Motion tokens and reduced-motion behavior.
- Golden AI fixture format.

**Exit gate:** schemas validate representative Basic and Pro Build Packs; no UI implementation depends on untyped AI text.

### Phase 1 — Application foundation

- React/Vite/Worker project foundation.
- Supabase migrations, Auth, RLS.
- Google and email passwordless login.
- Landing idea preservation through auth.
- Dashboard and three-project Basic limit.

**Exit gate:** authenticated user can create, list, open, and soft-delete projects without AI.

### Phase 2 — Adaptive builder

- Gemini provider interface and hosted secret integration.
- Planning session APIs.
- One-question flow.
- Live canonical blueprint patches.
- React Flow graph plus accessible outline.
- Manual structured editing.
- Readiness and unresolved summary.

**Exit gate:** golden fixtures complete a planning session and preserve all decisions in canonical state.

### Phase 3 — Build Pack and adapters

- Finalization transaction and schema repair.
- Basic Build Pack renderer.
- Advanced section renderer behind entitlement.
- Markdown/ZIP export.
- Codex, Gemini CLI/Antigravity, Claude Code adapters.
- Traceability validation.

**Exit gate:** Basic user can finish and export a genuinely usable pack with all three adapters.

### Phase 4 — Usage, BYOK, and abuse controls

- Lifetime Basic credits.
- Pro period usage ledger.
- Five hosted refinements.
- AES-GCM BYOK storage and validation.
- Funding-source selection.
- Rate limits, concurrency lock, CAPTCHA/risk challenge, global circuit breaker.
- Privacy disclosure.

**Exit gate:** no failure or retry double-charges usage; no user key appears in client responses or logs.

### Phase 5 — Pro workflow and billing

- Quick/Standard/Deep depth.
- Lean/Balanced/Rigorous style.
- Advanced Build Pack sections.
- AI impact proposals and selective apply.
- Version history, diff, restore.
- Midtrans checkout, webhooks, entitlement activation/extension.

**Exit gate:** verified settled transaction activates the correct fixed term and Pro features; redirect alone cannot activate access.

### Phase 6 — Polish, evaluation, and launch hardening

- Landing-to-builder visual transition.
- Graph choreography and semantic icon motion.
- Performance profiling.
- Accessibility audit.
- Full browser regression suite.
- AI golden evaluation gate.
- Cost dashboard and model-route tuning.
- Terms, privacy, refund policy, support process.

**Exit gate:** launch checklist and rollback/circuit-breaker procedures verified.

---

## 23. MVP Acceptance Criteria

The MVP is releasable only when all critical criteria pass.

### Product

- A new user can enter an idea before login and recover it after login.
- The interview asks one adaptive question at a time.
- Questions demonstrably branch based on prior answers.
- User can stop and review unresolved items without the system fabricating answers.
- Blueprint updates live and is editable within the defined hierarchy.
- Pro impact proposals require explicit approval.
- Basic output is complete, readable, editable, and downloadable.
- All three launch adapters render from the same canonical revision.

### Entitlements

- Basic receives exactly five lifetime hosted Build Packs.
- Basic can keep no more than three active projects.
- BYOK never consumes hosted credits.
- One hosted Build Pack includes five successful refinements.
- Pro receives 30 hosted Build Packs per 30-day entitlement slice.
- A 90-day Pro purchase creates three consecutive, non-overlapping 30-day slices; unused credits do not roll over.
- Archiving or deleting a project never refunds a hosted credit.
- Expired Pro projects remain accessible under Basic-safe behavior.

### Security

- Owner Gemini key never reaches browser or database.
- Saved BYOK is encrypted and never returned in plaintext.
- All user data is protected by RLS and server authorization.
- AI and analytics logs contain no raw prompt/attachment/secret content.
- Payment redirect cannot activate Pro.
- Webhooks and finalization are idempotent.

### Quality

- Every canonical object validates.
- No adapter changes requirement meaning.
- Dependency cycles are rejected or explicitly surfaced.
- Basic and Pro API responses do not leak unauthorized sections.
- Core flows pass at 360 px and desktop widths.
- Reduced-motion mode remains fully usable.
- Accessible outline exposes all blueprint content without relying on canvas.

---

## 24. Risks and Mitigations

| Risk | Consequence | Mitigation |
| --- | --- | --- |
| Shared free-tier limits are exhausted | Basic generation unavailable | Circuit breaker, queue/concurrency limit, clear status, BYOK option, paid-tier migration readiness |
| 30 Pro packs cost more than expected | Negative margin | Capability routing, token caps, telemetry, beta pricing, adjust future quotas without retroactive hidden changes |
| Adaptive interview becomes too long | User abandonment | Readiness display, Standard budget, stop/review option, Quick mode for Pro |
| AI silently invents requirements | False confidence | Decision states, unresolved register, source-answer traceability, schema and contradiction checks |
| Blueprint becomes visually overwhelming | Poor usability/performance | Collapse modules, phase filters, outline view, auto-layout, virtualization |
| BYOK credential breach | User financial/security harm | Encryption, redaction, narrow decryption path, rotation/delete, security tests, optional storage |
| Paywall feels manipulative | Low trust and conversion | Complete Basic output, transparent locked-section previews, no surprise wall after interview |
| Brand/domain collision | Rework and legal risk | Registrar, trademark, social-handle, and Indonesian/global business-name checks before identity investment |
| Fixed-term renewal is mistaken for auto-renew | Billing confusion | Explicit copy: access period, no automatic charge, expiry reminders |

---

## 25. Decisions Still Required Before Production Launch

These are not blockers for a visual prototype or core implementation, but they must be resolved before production payments or public branding:

1. Registrar-confirmed domain for **Rangkai**.
2. Trademark and major-market naming check.
3. Merchant/legal entity and Midtrans onboarding readiness.
4. Refund and cancellation policy for fixed-term purchases.
5. Data retention periods for deleted projects, revisions, and operational logs.
6. Exact numeric fair-use ceiling for Pro projects if abuse appears.
7. Production model IDs mapped to `fast`, `balanced`, and `deep` after cost/quality benchmark.
8. Hosted Basic strategy if free-tier availability cannot support public traffic.
9. Tax/invoice requirements.
10. Support contact and incident communication process.

---

## 26. Source Notes

Rangkai is its own product and methodology. The following primary sources informed specific design choices:

- [Matt Pocock Skills](https://github.com/mattpocock/skills) — adaptive grilling and domain-modeling concepts.
- [Superpowers](https://github.com/obra/superpowers) — align/design before implementation and systematic engineering workflow.
- [Ponytail](https://github.com/DietrichGebert/ponytail) — YAGNI and minimum-sufficient implementation pressure.
- [GitHub Spec Kit](https://github.com/github/spec-kit) — separation of specification, technical plan, and tasks.
- [OpenSpec](https://github.com/Fission-AI/OpenSpec) — proposal/spec/design/task artifacts and editable change workflows.
- [Planning with Files](https://github.com/OthmanAdi/planning-with-files) — persistent plan/progress artifacts for long-running agent work.
- [Motion](https://motion.dev/) — MIT React animation foundation.
- [GSAP pricing](https://gsap.com/pricing/) — current free availability for the full animation library.
- [React Flow](https://reactflow.dev/) — MIT node-based UI and graph interaction.
- [React Flow layout guidance](https://reactflow.dev/learn/layouting/layouting) — Dagre for simple directed tree layout.
- [Hono on Cloudflare Workers](https://hono.dev/docs/getting-started/cloudflare-workers) — Web-Standards API runtime.
- [Cloudflare Workers limits](https://developers.cloudflare.com/workers/platform/limits/) — free-plan request and CPU constraints.
- [Supabase pricing](https://supabase.com/pricing) — current free-plan limits.
- [Supabase passwordless email](https://supabase.com/docs/guides/auth/auth-email-passwordless) and [Google login](https://supabase.com/docs/guides/auth/social-login/auth-google) — launch authentication methods.
- [Supabase identity linking](https://supabase.com/docs/guides/auth/auth-identity-linking) — linking verified identities sharing an email.
- [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing) — model cost differences and current free/paid data-use table.
- [Gemini API rate limits](https://ai.google.dev/gemini-api/docs/rate-limits) — project-tier capacity and rate-limit behavior.
- [Midtrans QRIS](https://docs.midtrans.com/docs/introduction-qris-payment) and [QRIS fee](https://docs.midtrans.com/docs/what-is-the-applicable-transaction-fee-for-qris) — launch payment channel.
- [Midtrans subscriptions](https://docs.midtrans.com/reference/create-subscription) — later recurring-payment path, explicitly out of MVP.

---

## 27. Final Locked Decision Register

| Decision | Locked value |
| --- | --- |
| Product name | Rangkai |
| Primary user | AI coding beginner/intermediate |
| MVP job type | New project from idea |
| Platform | Responsive web only; no PWA/native apps |
| Core UX | Split-screen adaptive question + live blueprint |
| Mobile UX | Questions/Blueprint tabs |
| Blueprint | Editable structured hierarchy |
| Hierarchy | Product → Module → Feature → Subfeature |
| Change propagation | AI proposes impact; user approves |
| Canonical output | Structured Build Pack rendered to Markdown/ZIP |
| Launch adapters | Codex, Gemini CLI/Antigravity, Claude Code |
| Adapter access | Available in Basic and Pro |
| Basic saved projects | 3 active |
| Basic hosted quota | 5 lifetime per account |
| Pro hosted quota | 30 per month |
| Hosted pack bundle | 1 Build Pack + 5 refinements |
| Plans | Free + one Pro |
| Pro pricing | Rp149k/30 days or Rp399k/90 days |
| Payment | Fixed-term, manual renewal |
| Authentication | Google + email passwordless |
| BYOK | Gemini only at launch |
| BYOK access | Unlimited Basic; advanced workflow requires Pro |
| Key storage | Optional encrypted server-side |
| Model selection | Automatic capability routing |
| Planning UI | Adaptive default + advanced controls |
| Input | Text + limited images/Markdown/text files |
| Language | Indonesia-first, technical English where clearer |
| Visual direction | Light editorial landing + dark builder |
| Animation | Motion primary; GSAP for justified complex sequences |
