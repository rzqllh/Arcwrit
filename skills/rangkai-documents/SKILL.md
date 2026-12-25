---
name: rangkai-documents
description: Generate, compare, select, skip, resume or audit project documents, product requirements, architecture, UX/design, specifications, task breakdowns, business/creative deliverables or skill templates. Choose only artifacts needed after discussing alternatives and trade-offs; support fresh or existing projects without assuming decisions or overwriting files.
---

# Project documents and evidence

Locate the installed `rangkai-resources` beside the skills directory (or the verified configured resource path). In a source checkout use the package directory. Read `lib/catalog.json` there, and use `lib/document-catalog.mjs` for deterministic listing, source lookup, selection, draft generation and structural auditing. The catalog is authoritative for artifact IDs, aliases, actual upstream resources, module categories, runtime hints and provenance. Do not activate nested vendor SKILL files independently; they are references, not additional registered skills.

## Discover and select

1. Understand the outcome and ask whether this is a **fresh project** or **continuation of an existing one** only when not evident. For existing code, identify current relevant evidence and artifacts before proposing new work; inspect only what the request needs. Never replace a valid existing document just because a template is available.
2. List fitting artifacts with `listArtifacts()`; keep product/engineering/design resources and optional founder, creative and skill-authoring routes available. Explain practical differences between plausible deliverables, especially where upstream contracts overlap. If an alias is ambiguous (`proposal` can mean a change proposal or founder proposal), offer the actual candidates; do not pick silently.
3. Give the user a recommendation and **Generate / Skip** choice for each applicable artifact. Ask only unresolved meaningful decisions. Read `lib/project-state.mjs` for its API; where project-state is wanted, use `readProjectState`, `chooseProjectMode`, `recordDecision` and `decisionContext` for actual confirmed choices, pending assumptions, justified reversals and scoped exceptions. Do not force state creation for skip or unconfirmed choices. A request to skip does not authorize changing or deleting existing documents.
4. For accepted artifacts, read `readTemplate(id)` and linked guidance/rubrics/helpers. Preserve chosen scope and mandatory clauses; do not merge a proposal, PRD, spec delta and implementation tasks into competing copies. The OpenSpec change/spec workflow is canonical for change-state and delta requirements. Other documents are a source of context or linked companions, not a competing source of approved requirements.

## Generate a draft

The document helper exports `selectArtifact(id, { action, mode })` (no write), `generateDocument({ id, action, mode, confirmed, projectRoot, outputPath, content?, evidence?, resourceDir? })`, and `auditExistingDocument({ id, projectRoot, existingPath, resourceDir? })`. Use these locally through Node from the verified resource folder; the person should not need to run workflow CLI commands. `confirmed: true` requires actual explicit selection of the artifact and its intended output. A generated result is always a draft until user review. Keep current document and state files intact; do not turn a skipped choice into an empty file.

- Markdown templates are scaffolds, not completed requirements. Read their structure, then facilitate freeform, step-by-step or fast review using the chosen mode. If only a scaffold is requested, don't invent user values. When the user supplies content, use the actual selected template and reflect grounded inputs. Mark assumptions and open questions; distinguish asked decisions from recommended alternatives. Ask before making a conflicting choice binding.
- Catalog workflow-generated outputs such as Anti-Slop audit, measured design tokens, delivery gate and Toolsmith shapes use source paths as a reference **not an output template**. Run the applicable capability according to its verified requirements, prepare actual draft content, and supply real evidence references where required. Do not write invented measurements, fake audit PASS findings, or a vendor instruction file as the deliverable.
- For TOML, YAML, tickets, source specs, archives, skills, or other structured changes, use the relevant routed helper workflow and actual schema rather than the Markdown writer. Do not emit malformed scaffolds as completed state. Keep helper execution conditional on available authorized tools, documented prerequisites, and user approval where required. Report inability instead of silently weakening the capability.
- Review an existing artifact read-only through `auditExistingDocument`. Its missing headings and unresolved marker counts are structural hints, not proof of a defect. Check semantically against project evidence and applicable rubric. Offer a targeted draft patch or new path; only authorized, scoped changes may edit an existing file.

## Deliver and close

Show generated paths, selected/skipped artifacts, source references, unresolved assumptions and exactly what was checked. Never claim review, validation, measurement or approval that did not happen. If the person approves a later decision change, reconcile linked contracts and affected task/verification records rather than rewriting history silently. Preserve all unrelated documents, source data and user-owned files.
