# Phase 0 Contract Completion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Complete and verify only the Phase 0 contracts and design foundations required by `docs/MASTER_SPEC.md`.

**Architecture:** Keep runtime schemas and deterministic validators in `@rangkai/shared`, pure entitlement/state policies in `domain`, and CSS/TypeScript tokens in `@rangkai/design-tokens`. Strengthen the existing modules in place, add no application scaffold, and drive every behavior change through a failing Vitest test.

**Tech Stack:** pnpm workspace, TypeScript 5, Zod 3, Vitest 1, Tailwind CSS v4 CSS-first tokens.

## Global Constraints

- Phase 0 contains only shared contracts, schemas, deterministic domain logic, design tokens, and test fixtures.
- Do not add React, Vite application scaffolding, Hono, Cloudflare Worker, Supabase, or functional UI/backend code.
- Basic hosted usage is five successful Build Packs once per account and three active projects.
- Pro hosted usage is 30 successful Build Packs per consecutive 30-day entitlement slice.
- One successfully committed hosted Build Pack receives five refinement slots; BYOK consumes no hosted usage.
- Project, planning-session, and usage-ledger transitions must match the locked transition maps.
- Tailwind semantic mappings use `@theme inline`; runtime values live under `:root` and `[data-theme="builder"]`.
- Motion durations are 0.12, 0.20, 0.32, and 0.56 seconds, with instant reduced-motion equivalents.
- This provided checkout has no `.git` directory. Preserve every existing file and skip commit commands unless Git metadata is restored.

---

### Task 1: Strict canonical Build Pack schemas and representative fixtures

**Files:**

- Modify: `packages/shared/src/schema/buildPack.ts`
- Modify: `packages/shared/src/tests/buildPack.test.ts`
- Modify: `packages/shared/src/tests/fixtures/build-packs/basic.habit-tracker.pack.json`
- Modify: `packages/shared/src/tests/fixtures/build-packs/pro.ecommerce-pos.pack.json`
- Modify: `packages/shared/src/tests/fixtures/fixtureSchema.ts`
- Create: `packages/shared/src/tests/fixtures.test.ts`

**Interfaces:**

- Produces: strict `basicBuildPackSchema`, `proBuildPackSchema`, `requirementSchema`, `decisionSchema`, and types inferred with `z.infer`.
- Consumes: the canonical top-level sections and Basic/Pro split locked in `MASTER_SPEC.md`.

- [x] **Step 1: Write failing strictness and fixture tests**

```ts
it("rejects Pro entity fields nested in a Basic pack", () => {
  const pack = structuredClone(basicPack);
  Object.assign(pack.dataModel.entities[0], { fields: [] });
  expect(basicBuildPackSchema.safeParse(pack).success).toBe(false);
});

it("validates every checked-in AI golden fixture", () => {
  expect(aiFixtureSchema.safeParse(aiFixture).success).toBe(true);
});
```

- [x] **Step 2: Run the focused tests and confirm RED**

Run: `pnpm --filter @rangkai/shared test -- src/tests/buildPack.test.ts src/tests/fixtures.test.ts`

Expected: nested Pro fields are silently stripped or the new fixture test is absent.

- [x] **Step 3: Replace permissive objects with strict structured schemas**

```ts
export const requirementSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    sourceFeatureIds: z.array(z.string().uuid()),
  })
  .strict();

export type Requirement = z.infer<typeof requirementSchema>;
```

Use strict objects for nodes, dependencies, entities, tasks, acceptance criteria, decisions, screens, API contracts, and Pro-only sections. Basic nodes must use `visibility: z.literal('basic')`; Pro may contain both visibility levels. Remove every `z.any()` from canonical schemas.

- [x] **Step 4: Update Basic and Pro fixtures to the strict contracts**

Give acceptance criteria and structured Pro requirements stable IDs. Keep the fixture directories and naming conventions unchanged.

- [x] **Step 5: Run focused tests and confirm GREEN**

Run: `pnpm --filter @rangkai/shared test -- src/tests/buildPack.test.ts src/tests/fixtures.test.ts`

Expected: all focused tests pass.

- [ ] **Step 6: Commit when Git is available** — blocked because this checkout has no `.git` metadata.

```bash
git add packages/shared/src/schema/buildPack.ts packages/shared/src/tests
git commit -m "feat(shared): harden build pack contracts"
```

### Task 2: Deterministic blueprint, traceability, and revision validation

**Files:**

- Modify: `packages/shared/src/schema/blueprintValidation.ts`
- Modify: `packages/shared/src/schema/traceabilityValidation.ts`
- Modify: `packages/shared/src/schema/revisionValidation.ts`
- Modify: `packages/shared/src/tests/validation.test.ts`

**Interfaces:**

- Produces: `validateBlueprint(nodes, dependencies, context)`, `validateTraceability(pack)`, and `validateStableIds(previousPack, nextPack, changeSet)`.
- Consumes: strict schemas from Task 1.

- [x] **Step 1: Write failing validator tests**

```ts
expect(
  validateBlueprint(nodes, dependencies, { sourceAnswerIds: ["a1"] }).errors,
).toContain("Node ... references missing source answer a2");

expect(validateTraceability(packWithUnknownTaskRef).valid).toBe(false);
expect(validateTraceability(packWithStructuredDecisionMismatch).valid).toBe(
  false,
);

const changeSet = {
  operations: [{ type: "rename", nodeId: featureId }],
} as const;
expect(validateStableIds(previous, renamedWithNewId, changeSet).valid).toBe(
  false,
);
```

- [x] **Step 2: Run focused validation tests and confirm RED**

Run: `pnpm --filter @rangkai/shared test -- src/tests/validation.test.ts`

Expected: missing source answers, unknown task sources, structured contradictions, and untracked ID replacements are not rejected.

- [x] **Step 3: Implement blueprint reference validation**

```ts
export interface BlueprintValidationContext {
  sourceAnswerIds: readonly string[];
}
```

Validate node `dependencyIds`, top-level dependency endpoints, every source-answer reference, exact hierarchy, unique IDs, and cycles over all dependency relations.

- [x] **Step 4: Implement structured traceability checks**

Build sets of feature/subfeature IDs and structured requirement IDs. Reject empty or unknown task source refs, feature/subfeature nodes without tasks, undefined screen entities, undefined API permissions, `must` nodes scheduled only after the first delivery phase, and confirmed-decision linked selections whose structured values differ.

- [x] **Step 5: Implement operation-aware revision validation**

```ts
export type RevisionChange =
  | { type: "add"; nodeId: string }
  | { type: "remove"; nodeId: string }
  | { type: "rename" | "edit" | "move"; nodeId: string };

export interface RevisionChangeSet {
  operations: readonly RevisionChange[];
}
```

Require adds/removals to be declared, preserve the ID for edit/rename/move operations, reject type mutation, and reject undeclared changes to unrelated nodes.

- [x] **Step 6: Run focused validation tests and confirm GREEN**

Run: `pnpm --filter @rangkai/shared test -- src/tests/validation.test.ts`

Expected: all validation tests pass.

- [ ] **Step 7: Commit when Git is available** — blocked because this checkout has no `.git` metadata.

```bash
git add packages/shared/src/schema packages/shared/src/tests/validation.test.ts
git commit -m "feat(shared): complete deterministic validators"
```

### Task 3: Typed state and entitlement policies

**Files:**

- Modify: `packages/shared/src/domain/stateMachine.ts`
- Modify: `packages/shared/src/domain/entitlements.ts`
- Modify: `packages/shared/src/domain/glossary.ts`
- Modify: `packages/shared/src/schema/api.ts`
- Modify: `packages/shared/src/tests/stateMachine.test.ts`
- Modify: `packages/shared/src/tests/entitlements.test.ts`
- Create: `packages/shared/src/tests/api.test.ts`

**Interfaces:**

- Produces: exported readonly transition maps, `createProEntitlementSlices`, `reserveHostedUsage`, `canUseHostedRefinement`, `validateCreditAdjustment`, and a strict `apiErrorSchema`.
- Consumes: entitlement constants and lifecycle rules from sections 5, 13, 14, and 15 of `MASTER_SPEC.md`.

- [x] **Step 1: Write failing state, ledger, and API tests**

```ts
expect(createProEntitlementSlices("2026-08-11T00:00:00.000Z", 90)).toHaveLength(
  3,
);
expect(reserveHostedUsage([existing], sameRequest)).toEqual({
  entry: existing,
  created: false,
});
expect(canUseHostedRefinement(entries, "pack-1", "user-1")).toEqual({
  allowed: false,
  remaining: 0,
});
expect(
  validateCreditAdjustment({
    actorId: "",
    reason: "",
    amount: 1,
    timestamp: "",
  }).valid,
).toBe(false);
expect(apiErrorSchema.safeParse(errorWithExtraField).success).toBe(false);
```

- [x] **Step 2: Run focused domain tests and confirm RED**

Run: `pnpm --filter @rangkai/shared test -- src/tests/stateMachine.test.ts src/tests/entitlements.test.ts src/tests/api.test.ts`

Expected: the new policy functions and strict API behavior do not exist.

- [x] **Step 3: Export exact readonly transition maps**

Archived restoration accepts only the recorded non-archived prior status. Completed/abandoned planning sessions and committed/released ledger entries remain terminal.

- [x] **Step 4: Implement pure entitlement slice and usage-ledger policy**

```ts
export interface UsageLedgerEntry {
  id: string;
  idempotencyKey: string;
  kind: "pack" | "refinement" | "credit_adjustment";
  status: "reserved" | "committed" | "released";
  fundingSource: "hosted" | "byok";
  buildPackId?: string;
  parentBuildPackId?: string;
  amount: number;
}
```

Use one lifetime Basic period, explicit non-overlapping 30-day Pro slices, no rollover/refund, BYOK zero consumption, pack-specific five-refinement limits, required credit-adjustment audit fields, and idempotency-key replay without a second reservation.

- [x] **Step 5: Tighten glossary and API error envelope**

Replace `z.any()` details with `z.record(z.unknown())`, require non-empty strings, and apply `.strict()` at both envelope levels. Add the ledger, entitlement slice, decision state, and revision terms to the code-level glossary.

- [x] **Step 6: Run focused domain tests and confirm GREEN**

Run: `pnpm --filter @rangkai/shared test -- src/tests/stateMachine.test.ts src/tests/entitlements.test.ts src/tests/api.test.ts`

Expected: all focused tests pass.

- [ ] **Step 7: Commit when Git is available** — blocked because this checkout has no `.git` metadata.

```bash
git add packages/shared/src/domain packages/shared/src/schema/api.ts packages/shared/src/tests
git commit -m "feat(shared): model entitlement ledger policies"
```

### Task 4: Valid Tailwind v4 design and motion token package

**Files:**

- Modify: `packages/design-tokens/src/theme.css`
- Modify: `packages/design-tokens/src/motion.ts`
- Modify: `packages/design-tokens/src/motion.test.ts`
- Modify: `packages/design-tokens/package.json`

**Interfaces:**

- Produces: package-root motion export, `./theme.css` export, runtime CSS custom properties, Tailwind semantic aliases, and reduced-motion CSS overrides.
- Consumes: locked visual direction and duration values from section 17 of `MASTER_SPEC.md`.

- [x] **Step 1: Write failing token-contract tests**

```ts
expect(themeCss).toContain(":root {");
expect(themeCss).toContain('[data-theme="builder"] {');
expect(themeCss).toMatch(
  /@theme inline\s*{[\s\S]*var\(--rangkai-color-primary\)/,
);
expect(themeCss).toContain("@media (prefers-reduced-motion: reduce)");
```

- [x] **Step 2: Run token tests and confirm RED**

Run: `pnpm --filter @rangkai/design-tokens test`

Expected: runtime selectors are incorrectly nested inside `@theme inline` and CSS reduced-motion values are absent.

- [x] **Step 3: Separate runtime values from Tailwind semantic mappings**

```css
:root {
  --rangkai-color-primary: #10b981;
  --rangkai-duration-instant: 120ms;
}

[data-theme="builder"] {
  --rangkai-color-primary: #34d399;
}

@theme inline {
  --color-primary: var(--rangkai-color-primary);
  --duration-instant: var(--rangkai-duration-instant);
}
```

Include editorial light surfaces, layered graphite builder surfaces, off-white text, mint primary, violet secondary, restrained coral warning/destructive, and zero-duration reduced-motion values.

- [x] **Step 4: Correct package exports without adding dependencies**

Expose `dist/index.js` at the package root and `src/theme.css` as `./theme.css`, matching files that the current TypeScript build actually emits.

- [x] **Step 5: Run token tests, typecheck, and build**

Run: `pnpm --filter @rangkai/design-tokens test`

Run: `pnpm --filter @rangkai/design-tokens typecheck`

Run: `pnpm --filter @rangkai/design-tokens build`

Expected: all commands pass and declared package entrypoints exist.

- [ ] **Step 6: Commit when Git is available** — blocked because this checkout has no `.git` metadata.

```bash
git add packages/design-tokens
git commit -m "fix(tokens): align Tailwind v4 foundations"
```

### Task 5: Full Phase 0 exit-gate verification

**Files:**

- Verify: all Phase 0 source, fixtures, configuration, and plan files.

**Interfaces:**

- Consumes: Tasks 1-4.
- Produces: evidence-backed PASS/FAIL result and a Phase 1 file-by-file plan only if Phase 0 passes.

- [x] **Step 1: Run frozen install and complete repository checks**

```bash
pnpm install --frozen-lockfile
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

- [x] **Step 2: Verify package entrypoints and file scope**

Confirm no `apps/web`, React, Vite application, Hono, Cloudflare Worker, or Supabase implementation was added. Confirm both declared package entrypoints exist after build.

- [x] **Step 3: Run whitespace validation**

Run `git diff --check` when `.git` metadata is available. In this checkout, report the command as blocked by the missing repository metadata and perform a direct trailing-whitespace/conflict-marker scan over changed text files instead.

- [x] **Step 4: Re-read the Phase 0 checklist against fresh evidence**

Record each requirement as present, missing, or blocked. Do not infer Phase 0 completion from passing scripts alone.
