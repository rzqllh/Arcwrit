# Upstream capability matrix

Arcwrit is an independent skills-first package. This matrix is derived from the pinned source trees, not from README feature claims. Each pointer is relative to the installed resource root. An available route is not by itself a claim of executed parity. Optional modules remain selectable; no source capability is removed merely because two workflows overlap.

## Rules for merging

- OpenSpec is the canonical change/delta/spec/validation/archive workflow. BMAD contributes richer user discovery, document templates, explicit requirement-to-evidence trace, hierarchy and optional workflow helpers. Link to the canonical document instead of maintaining two competing specs.
- Anti-Slop rules and pixel measurements extend the quality gate for relevant UI, copy, comments and design; its audit and measured design are workflows, never fabricated upstream templates or invented measurement evidence.
- Every artifact offers Generate or Skip; fresh and existing projects have separate paths. User owns binding decisions. Defaults are proposals until accepted. Existing documents are not overwritten by the document helper.
- Runtime helpers remain optional by capability; `npx` entry is installation/maintenance only. Source instructions are not permission to execute scripts, contact services, publish tracker items, or bypass host controls.
- Build/review/verify remain distinct. Tests, real evidence, approvals and release gates retain state. Unrun checks are not marked passed.

## Capability registry (including compatibility and inert module records)

| Upstream module | Entry | State | Function / source |
| --- | --- | --- | --- |
| bmad/core-tools | `bmad` | active | Setup, status, updates, migrations, active_initiative, module help ([source](../vendor/bmad/skills/core-tools/bmad/SKILL.md)) |
| bmad/core-tools | `bmad-advanced-elicitation` | active | AE or Advanced Elicitation on answers or drafts ([source](../vendor/bmad/skills/core-tools/bmad-advanced-elicitation/SKILL.md)) |
| bmad/core-tools | `bmad-brainstorming` | active | Human-led divergent brainstorming to discover and expand your own ideas ([source](../vendor/bmad/skills/core-tools/bmad-brainstorming/SKILL.md)) |
| bmad/core-tools | `bmad-customize` | active | Skill, cross-skill rules, central overrides, and template edits (_bmad/custom/) ([source](../vendor/bmad/skills/core-tools/bmad-customize/SKILL.md)) |
| bmad/core-tools | `bmad-deep-recon` | active | Cited answers across code, PDFs, datasets or web ([source](../vendor/bmad/skills/core-tools/bmad-deep-recon/SKILL.md)) |
| bmad/core-tools | `bmad-distill` | active | Whole-source notes with decisions and actions ([source](../vendor/bmad/skills/core-tools/bmad-distill/SKILL.md)) |
| bmad/core-tools | `bmad-facilitate` | active | Coaches, updates, or validates structured docs from unowned templates ([source](../vendor/bmad/skills/core-tools/bmad-facilitate/SKILL.md)) |
| bmad/core-tools | `bmad-forge-idea` | active | Stress-tests a half-formed idea until hardened, killed, or clarified ([source](../vendor/bmad/skills/core-tools/bmad-forge-idea/SKILL.md)) |
| bmad/core-tools | `bmad-party-mode` | active | Multi-persona roundtable or focus-group debate ([source](../vendor/bmad/skills/core-tools/bmad-party-mode/SKILL.md)) |
| bmad/core-tools | `bmad-review` | active | Parallel independent review lenses on a diff, branch, or doc ([source](../vendor/bmad/skills/core-tools/bmad-review/SKILL.md)) |
| bmad/core-tools | `bmad-shard-pro` | active | Split >50 KB markdown docs or add line-indexed TOC ([source](../vendor/bmad/skills/core-tools/bmad-shard-pro/SKILL.md)) |
| bmad/core-tools | `bmod-core-tools` | metadata | Required module metadata, not invoked ([source](../vendor/bmad/skills/core-tools/bmod-core-tools/SKILL.md)) |
| bmad/creative | `bmad-creative-agent-director` | active | Author-voiced writing, stories/worlds, talks, decks, TRIZ/rooms ([source](../vendor/bmad/skills/creative/bmad-creative-agent-director/SKILL.md)) |
| bmad/founder | `bmad-founder-agent-advisor` | active | Ideas, pricing/runway math, fundraising, hiring, co-founders ([source](../vendor/bmad/skills/founder/bmad-founder-agent-advisor/SKILL.md)) |
| bmad/method | `bmad-agent-analyst` | active | Pre-commitment discovery documents, experiments, and repo AGENTS.md context ([source](../vendor/bmad/skills/method/bmad-agent-analyst/SKILL.md)) |
| bmad/method | `bmad-agent-architect` | active | Architecture spines, technical seams, APIs, ADRs, security ([source](../vendor/bmad/skills/method/bmad-agent-architect/SKILL.md)) |
| bmad/method | `bmad-agent-dev` | active | Quick spec, direct/orchestrated build (interactive/auto), PR comments, simplify, refactor, debug, E2E tests ([source](../vendor/bmad/skills/method/bmad-agent-dev/SKILL.md)) |
| bmad/method | `bmad-agent-pm` | active | Product discovery and PRDs (program/initiative/epic) ([source](../vendor/bmad/skills/method/bmad-agent-pm/SKILL.md)) |
| bmad/method | `bmad-agent-po` | active | Minimal Altitude SOT, slicing, Epic Inception, board, REPLAN ([source](../vendor/bmad/skills/method/bmad-agent-po/SKILL.md)) |
| bmad/method | `bmad-agent-ux-designer` | active | UX-first, trigger-map, brand, website, DESIGN/EXPERIENCE.md, ux-audit, Stitch/Figma ([source](../vendor/bmad/skills/method/bmad-agent-ux-designer/SKILL.md)) |
| bmad/method | `bmad-build` | deprecated → bmad-agent-dev | Deprecated alias (use bmad-agent-dev) ([source](../vendor/bmad/skills/method/bmad-build/SKILL.md)) |
| bmad/method | `bmad-build-auto` | deprecated → bmad-agent-dev auto | Deprecated legacy bmad-loop alias (use bmad-agent-dev auto) ([source](../vendor/bmad/skills/method/bmad-build-auto/SKILL.md)) |
| bmad/method | `bmad-code-review` | active | Review PR, branch, commit, diff, ticket or result file, or audit code (low/medium/high) ([source](../vendor/bmad/skills/method/bmad-code-review/SKILL.md)) |
| bmad/method | `bmad-project-context` | active | Create, adopt, refresh, record pitfalls into, or audit lean AGENTS.md ([source](../vendor/bmad/skills/method/bmad-project-context/SKILL.md)) |
| bmad/method | `bmad-retrospective` | active | Improve agent checks, REVIEW.md, CONTRIBUTING.md, and lean AGENTS.md from any session, story, branch, epic, or project (plus compact epic verdict) ([source](../vendor/bmad/skills/method/bmad-retrospective/SKILL.md)) |
| bmad/method | `bmad-walkthrough` | active | Guided block-by-block human walkthrough of commit, PR, file, or dir ([source](../vendor/bmad/skills/method/bmad-walkthrough/SKILL.md)) |
| bmad/method | `bmod-method` | metadata | Required module metadata, not invoked ([source](../vendor/bmad/skills/method/bmod-method/SKILL.md)) |
| bmad/toolsmith | `bmad-eval` | active | Test skills, overrides, triggers or routing. Design and grade evals. ([source](../vendor/bmad/skills/toolsmith/bmad-eval/SKILL.md)) |
| bmad/toolsmith | `bmad-toolsmith` | active | Build, edit, review, cut or convert skills and agents, design coached templates, package, validate or migrate modules ([source](../vendor/bmad/skills/toolsmith/bmad-toolsmith/SKILL.md)) |
| bmad/toolsmith | `bmod-toolsmith` | metadata | Required module metadata, not invoked ([source](../vendor/bmad/skills/toolsmith/bmod-toolsmith/SKILL.md)) |
| openspec/spec-driven | `openspec` | active | The starting point for anything OpenSpec. Use for any edit to openspec/config.yaml, even a single rule. Use when the user asks for OpenSpec work without naming a skill, is unsure how to do something in OpenSpec, asks where a change stands or what to do next, or asks for several OpenSpec steps at once. Also use when the user says "openspec" and no more specific OpenSpec skill fits. ([source](../vendor/openspec/skills/openspec/SKILL.md)) |
| openspec/spec-driven | `openspec-apply-change` | active | Implement tasks from an OpenSpec change. Use when the user wants to start implementing, continue implementation, or work through tasks. Also use when the user says "openspec apply", "opsx apply", or "openspec implement". ([source](../vendor/openspec/skills/openspec-apply-change/SKILL.md)) |
| openspec/spec-driven | `openspec-archive-change` | active | Archive a completed OpenSpec change in the experimental workflow. Use when the user wants to finalize and archive a change after implementation is complete. Also use when the user says "openspec archive" or "opsx archive". ([source](../vendor/openspec/skills/openspec-archive-change/SKILL.md)) |
| openspec/spec-driven | `openspec-bulk-archive-change` | active | Archive multiple completed OpenSpec changes at once. Use when archiving several parallel changes. Also use for a plural archive request - "openspec bulk-archive", "opsx bulk-archive", "openspec archive all", or "openspec archive these changes". ([source](../vendor/openspec/skills/openspec-bulk-archive-change/SKILL.md)) |
| openspec/spec-driven | `openspec-continue-change` | active | Continue working on an OpenSpec change by creating the next artifact. Use when the user wants to progress their change, create the next artifact, or continue their workflow. Also use when the user says "openspec continue" or "opsx continue". ([source](../vendor/openspec/skills/openspec-continue-change/SKILL.md)) |
| openspec/spec-driven | `openspec-explore` | active | Enter OpenSpec explore mode - a thinking partner for exploring ideas, investigating problems, and clarifying requirements in a project that uses OpenSpec. Use when the user wants to think through something before or during an OpenSpec change. Also use when the user says "openspec explore" or "opsx explore". ([source](../vendor/openspec/skills/openspec-explore/SKILL.md)) |
| openspec/spec-driven | `openspec-ff-change` | active | Fast-forward through OpenSpec artifact creation. Use when the user wants to quickly create all artifacts needed for implementation without stepping through each one individually. Also use when the user says "openspec ff" or "opsx ff". ([source](../vendor/openspec/skills/openspec-ff-change/SKILL.md)) |
| openspec/spec-driven | `openspec-new-change` | active | Start a new OpenSpec change using the experimental artifact workflow. Use when the user wants to create a new feature, fix, or modification with a structured step-by-step approach. Also use when the user says "openspec new change" or "opsx new". ([source](../vendor/openspec/skills/openspec-new-change/SKILL.md)) |
| openspec/spec-driven | `openspec-onboard` | active | Guided onboarding for OpenSpec - walk through a complete workflow cycle with narration and real codebase work. Also use when the user says "openspec onboard" or "opsx onboard". ([source](../vendor/openspec/skills/openspec-onboard/SKILL.md)) |
| openspec/spec-driven | `openspec-propose` | active | Propose a new OpenSpec change with all artifacts generated in one step. Use when the user wants to quickly describe what they want to build and get a complete proposal with design, specs, and tasks ready for implementation. Also use when the user says "openspec propose" or "opsx propose". ([source](../vendor/openspec/skills/openspec-propose/SKILL.md)) |
| openspec/spec-driven | `openspec-sync-specs` | active | Sync delta specs from an OpenSpec change to main specs. Use when the user wants to update main specs with changes from a delta spec, without archiving the change. Also use when the user says "openspec sync" or "opsx sync". ([source](../vendor/openspec/skills/openspec-sync-specs/SKILL.md)) |
| openspec/spec-driven | `openspec-update-change` | active | Update an OpenSpec change by revising its existing planning artifacts and keeping them coherent with one another. Use when the user wants to revise a change's plan, fold new decisions into it, or reconcile its artifacts after an edit. Also use when the user says "openspec update change" or "opsx update". If the user means the openspec update CLI command, which refreshes generated files, run that command instead. Never edits code. ([source](../vendor/openspec/skills/openspec-update-change/SKILL.md)) |
| openspec/spec-driven | `openspec-verify-change` | active | Verify implementation matches OpenSpec change artifacts. Use when the user wants to validate that implementation is complete, correct, and coherent before archiving. Also use when the user says "openspec verify" or "opsx verify". ([source](../vendor/openspec/skills/openspec-verify-change/SKILL.md)) |
| anti-slop/quality | `antislop` | active | Anti Slop: Rules for AI Coding Agents. Use when a task generates, edits, or reviews UI, web pages, user-facing copy, or code comments. Not for backend, data, infrastructure, or test-only work. ([source](../vendor/anti-slop/skills/antislop/SKILL.md)) |
| anti-slop/quality | `antislop-pixel` | active | Reproduce a web UI 1:1 (Reference Website) or extract a measured Design System spec (design.md) from Screenshots (single or multi-state), Live Links, or Screen Recordings. Runs Step 0 preflight readiness checks first, adapts keyframes to cover long scrolls cleanly, keeps debug artifacts in .antislop-pixel/, and enforces calibrated pixel, structural, and zoom gates. ([source](../vendor/anti-slop/skills/antislop-pixel/SKILL.md)) |
| anti-slop/quality | `antislop-ui` | active | UI and visual skill for antislop. Use when building or editing any interface: color, layout, components, motion, and page performance. Load with the core. ([source](../vendor/anti-slop/skills/antislop-ui/SKILL.md)) |
| anti-slop/quality | `antislop-human` | active | Human and accessibility skill for antislop. Contrast, keyboard, focus, states, and interaction affordances for real people. Includes the contrast checker. Load with the core. ([source](../vendor/anti-slop/skills/antislop-human/SKILL.md)) |
| anti-slop/quality | `antislop-code` | active | Code comment hygiene for AI coding agents: remove generic AI-slop comments, keep the valuable ones, never touch the code. Load with the core. ([source](../vendor/anti-slop/skills/antislop-code/SKILL.md)) |
| anti-slop/quality | `antislop-copywriting` | active | Copy and text skill for antislop. Use when writing or editing prose: headlines, tone, CTAs, and anti-AI-writing patterns. Load with the core. ([source](../vendor/anti-slop/skills/antislop-copywriting/SKILL.md)) |
| anti-slop/quality | `antislop-layoutmobile` | active | Mobile layout skill for antislop. Use for layouts that reflow across screen sizes, phone to desktop: grids, overflow, tap targets. Load with the core. ([source](../vendor/anti-slop/skills/antislop-layoutmobile/SKILL.md)) |

## Actual generation templates and route outputs

Sixty upstream BMAD facilitated generation templates (35 development/product/UX, 17 founder, 8 creative) are preserved. In addition, specialized artifacts, four OpenSpec schema templates, and three Anti-Slop workflow outputs appear in the same selection catalog. `workflow` means there is no direct emit-ready template for the named result: the actual workflow/helper must produce it. Structured files are handled by their native helper rather than written as malformed Markdown.

| Artifact | Category | Form | Source |
| --- | --- | --- | --- |
| `creative/character` | creative | facilitated / template | [Character](../vendor/bmad/skills/creative/bmad-creative-agent-director/doc-templates/template-character.md) |
| `creative/design-thinking` | creative | facilitated / template | [Design Thinking](../vendor/bmad/skills/creative/bmad-creative-agent-director/doc-templates/template-design-thinking.md) |
| `creative/innovation-play` | creative | facilitated / template | [Innovation Play](../vendor/bmad/skills/creative/bmad-creative-agent-director/doc-templates/template-innovation-play.md) |
| `creative/presentation` | creative | facilitated / template | [Presentation](../vendor/bmad/skills/creative/bmad-creative-agent-director/doc-templates/template-presentation.md) |
| `creative/problem-solve` | creative | facilitated / template | [Problem Solve](../vendor/bmad/skills/creative/bmad-creative-agent-director/doc-templates/template-problem-solve.md) |
| `creative/story` | creative | facilitated / template | [Story](../vendor/bmad/skills/creative/bmad-creative-agent-director/doc-templates/template-story.md) |
| `creative/talk-script` | creative | facilitated / template | [Talk Script](../vendor/bmad/skills/creative/bmad-creative-agent-director/doc-templates/template-talk-script.md) |
| `creative/world` | creative | facilitated / template | [World](../vendor/bmad/skills/creative/bmad-creative-agent-director/doc-templates/template-world.md) |
| `founder/accelerator-application` | founder | facilitated / template | [Accelerator Application](../vendor/bmad/skills/founder/bmad-founder-agent-advisor/doc-templates/template-accelerator-application.md) |
| `founder/board-pack` | founder | facilitated / template | [Board Pack](../vendor/bmad/skills/founder/bmad-founder-agent-advisor/doc-templates/template-board-pack.md) |
| `founder/cofounder-agreement` | founder | facilitated / template | [Cofounder Agreement](../vendor/bmad/skills/founder/bmad-founder-agent-advisor/doc-templates/template-cofounder-agreement.md) |
| `founder/customer-interview-script` | founder | facilitated / template | [Customer Interview Script](../vendor/bmad/skills/founder/bmad-founder-agent-advisor/doc-templates/template-customer-interview-script.md) |
| `founder/first-hire` | founder | facilitated / template | [First Hire](../vendor/bmad/skills/founder/bmad-founder-agent-advisor/doc-templates/template-first-hire.md) |
| `founder/fundraising-plan` | founder | facilitated / template | [Fundraising Plan](../vendor/bmad/skills/founder/bmad-founder-agent-advisor/doc-templates/template-fundraising-plan.md) |
| `founder/ideal-customer` | founder | facilitated / template | [Ideal Customer](../vendor/bmad/skills/founder/bmad-founder-agent-advisor/doc-templates/template-ideal-customer.md) |
| `founder/investor-update` | founder | facilitated / template | [Investor Update](../vendor/bmad/skills/founder/bmad-founder-agent-advisor/doc-templates/template-investor-update.md) |
| `founder/launch-plan` | founder | facilitated / template | [Launch Plan](../vendor/bmad/skills/founder/bmad-founder-agent-advisor/doc-templates/template-launch-plan.md) |
| `founder/lean-canvas` | founder | facilitated / template | [Lean Canvas](../vendor/bmad/skills/founder/bmad-founder-agent-advisor/doc-templates/template-lean-canvas.md) |
| `founder/ninety-day-plan` | founder | facilitated / template | [Ninety Day Plan](../vendor/bmad/skills/founder/bmad-founder-agent-advisor/doc-templates/template-ninety-day-plan.md) |
| `founder/pitch-deck` | founder | facilitated / template | [Pitch Deck](../vendor/bmad/skills/founder/bmad-founder-agent-advisor/doc-templates/template-pitch-deck.md) |
| `founder/positioning` | founder | facilitated / template | [Positioning](../vendor/bmad/skills/founder/bmad-founder-agent-advisor/doc-templates/template-positioning.md) |
| `founder/pricing` | founder | facilitated / template | [Pricing](../vendor/bmad/skills/founder/bmad-founder-agent-advisor/doc-templates/template-pricing.md) |
| `founder/proposal` | founder | facilitated / template | [Proposal](../vendor/bmad/skills/founder/bmad-founder-agent-advisor/doc-templates/template-proposal.md) |
| `founder/startup-diagnostic` | founder | facilitated / template | [Startup Diagnostic](../vendor/bmad/skills/founder/bmad-founder-agent-advisor/doc-templates/template-startup-diagnostic.md) |
| `founder/validation-experiment` | founder | facilitated / template | [Validation Experiment](../vendor/bmad/skills/founder/bmad-founder-agent-advisor/doc-templates/template-validation-experiment.md) |
| `dev/agent-readiness` | dev | facilitated / template | [Agent Readiness](../vendor/bmad/skills/method/bmod-method/doc-templates/template-agent-readiness.md) |
| `dev/api-design` | dev | facilitated / template | [Api Design](../vendor/bmad/skills/method/bmod-method/doc-templates/template-api-design.md) |
| `dev/arch-enterprise` | dev | facilitated / template | [Enterprise Architecture Spine](../vendor/bmad/skills/method/bmod-method/doc-templates/template-arch-enterprise.md) |
| `dev/arch-epic` | dev | facilitated / template | [Epic Technical Design](../vendor/bmad/skills/method/bmod-method/doc-templates/template-arch-epic.md) |
| `dev/arch-spine` | dev | facilitated / template | [Architecture Spine](../vendor/bmad/skills/method/bmod-method/doc-templates/template-arch-spine.md) |
| `dev/brand-identity` | dev | facilitated / template | [Brand Identity](../vendor/bmad/skills/method/bmod-method/doc-templates/template-brand-identity.md) |
| `dev/brd` | dev | facilitated / template | [Business Requirements Document (BRD)](../vendor/bmad/skills/method/bmod-method/doc-templates/template-brd.md) |
| `dev/brief` | dev | facilitated / template | [Product Brief](../vendor/bmad/skills/method/bmod-method/doc-templates/template-brief.md) |
| `dev/business-case` | dev | facilitated / template | [Business Case](../vendor/bmad/skills/method/bmod-method/doc-templates/template-business-case.md) |
| `dev/charter` | dev | facilitated / template | [Charter](../vendor/bmad/skills/method/bmod-method/doc-templates/template-charter.md) |
| `dev/decision-record` | dev | facilitated / template | [Decision Record](../vendor/bmad/skills/method/bmod-method/doc-templates/template-decision-record.md) |
| `dev/design-direction` | dev | facilitated / template | [Design Direction](../vendor/bmad/skills/method/bmod-method/doc-templates/template-design-direction.md) |
| `dev/experiment` | dev | facilitated / template | [Experiment](../vendor/bmad/skills/method/bmod-method/doc-templates/template-experiment.md) |
| `dev/launch` | dev | facilitated / template | [Launch](../vendor/bmad/skills/method/bmod-method/doc-templates/template-launch.md) |
| `dev/migration-plan` | dev | facilitated / template | [Migration Plan](../vendor/bmad/skills/method/bmod-method/doc-templates/template-migration-plan.md) |
| `dev/narrative` | dev | facilitated / template | [Narrative](../vendor/bmad/skills/method/bmod-method/doc-templates/template-narrative.md) |
| `dev/opportunity` | dev | facilitated / template | [Opportunity](../vendor/bmad/skills/method/bmod-method/doc-templates/template-opportunity.md) |
| `dev/pitch` | dev | facilitated / template | [Pitch](../vendor/bmad/skills/method/bmod-method/doc-templates/template-pitch.md) |
| `dev/postmortem` | dev | facilitated / template | [Postmortem](../vendor/bmad/skills/method/bmod-method/doc-templates/template-postmortem.md) |
| `dev/prd-epic` | dev | facilitated / template | [Epic PRD](../vendor/bmad/skills/method/bmod-method/doc-templates/template-prd-epic.md) |
| `dev/prd-program` | dev | facilitated / template | [Program PRD](../vendor/bmad/skills/method/bmod-method/doc-templates/template-prd-program.md) |
| `dev/prd` | dev | facilitated / template | [Initiative PRD](../vendor/bmad/skills/method/bmod-method/doc-templates/template-prd.md) |
| `dev/prfaq` | dev | facilitated / template | [PRFAQ (Working Backwards)](../vendor/bmad/skills/method/bmod-method/doc-templates/template-prfaq.md) |
| `dev/production-readiness` | dev | facilitated / template | [Production Readiness](../vendor/bmad/skills/method/bmod-method/doc-templates/template-production-readiness.md) |
| `dev/prototype-plan` | dev | facilitated / template | [Prototype Plan](../vendor/bmad/skills/method/bmod-method/doc-templates/template-prototype-plan.md) |
| `dev/security-review` | dev | facilitated / template | [Security Review](../vendor/bmad/skills/method/bmod-method/doc-templates/template-security-review.md) |
| `dev/solution-design` | dev | facilitated / template | [Solution Design](../vendor/bmad/skills/method/bmod-method/doc-templates/template-solution-design.md) |
| `dev/srs` | dev | facilitated / template | [Software Requirements Specification (SRS)](../vendor/bmad/skills/method/bmod-method/doc-templates/template-srs.md) |
| `dev/tech-evaluation` | dev | facilitated / template | [Tech Evaluation](../vendor/bmad/skills/method/bmod-method/doc-templates/template-tech-evaluation.md) |
| `dev/trigger-map` | dev | facilitated / template | [Trigger Map](../vendor/bmad/skills/method/bmod-method/doc-templates/template-trigger-map.md) |
| `dev/ux-audit` | dev | facilitated / template | [UX Audit](../vendor/bmad/skills/method/bmod-method/doc-templates/template-ux-audit.md) |
| `dev/ux-epic` | dev | facilitated / template | [Epic UX Design](../vendor/bmad/skills/method/bmod-method/doc-templates/template-ux-epic.md) |
| `dev/ux-quick` | dev | facilitated / template | [Quick UX Spec](../vendor/bmad/skills/method/bmod-method/doc-templates/template-ux-quick.md) |
| `dev/ux-system` | dev | facilitated / template | [System UX Design](../vendor/bmad/skills/method/bmod-method/doc-templates/template-ux-system.md) |
| `dev/website-design` | dev | facilitated / template | [Website Design](../vendor/bmad/skills/method/bmod-method/doc-templates/template-website-design.md) |
| `dev/recon-report` | dev | scaffold / template | [Research and Evidence Report](../vendor/bmad/skills/core-tools/bmad-deep-recon/assets/report.template.md) |
| `dev/sharded-note` | dev | scaffold / template | [Source-preserving sharded note](../vendor/bmad/skills/core-tools/bmad-shard-pro/assets/sharded-note.md) |
| `dev/bug-ticket` | dev | scaffold / template | [Bug Ticket](../vendor/bmad/skills/method/bmad-agent-po/assets/bug-template.md) |
| `dev/epic-ticket` | dev | scaffold / template | [Epic Ticket](../vendor/bmad/skills/method/bmad-agent-po/assets/epic-template.md) |
| `dev/initiative-ticket` | dev | scaffold / template | [Initiative Ticket](../vendor/bmad/skills/method/bmad-agent-po/assets/initiative-template.md) |
| `dev/spike-ticket` | dev | scaffold / template | [Spike Ticket](../vendor/bmad/skills/method/bmad-agent-po/assets/spike-template.md) |
| `dev/story-ticket` | dev | scaffold / template | [Story Ticket](../vendor/bmad/skills/method/bmad-agent-po/assets/story-template.md) |
| `dev/ticket-ticket` | dev | scaffold / template | [Ticket Ticket](../vendor/bmad/skills/method/bmad-agent-po/assets/ticket-template.md) |
| `dev/ticket-breakdown` | dev | evidence-workflow / workflow | [Ticket Dependency Breakdown](../vendor/bmad/skills/method/bmad-agent-po/assets/tickets-template.toml) |
| `dev/review-log` | dev | evidence-workflow / workflow | [Guided Review Log](../vendor/bmad/skills/method/bmad-walkthrough/templates/log-template.md) |
| `toolsmith/document-template` | toolsmith | scaffold / template | [Custom Document Template](../vendor/bmad/skills/core-tools/bmad-facilitate/assets/template-document-template.md) |
| `toolsmith/document-rubric` | toolsmith | scaffold / template | [Custom Document Rubric](../vendor/bmad/skills/core-tools/bmad-facilitate/assets/rubric-document-template.md) |
| `toolsmith/plain-skill` | toolsmith | evidence-workflow / workflow | [Plain Skill](../vendor/bmad/skills/toolsmith/bmad-toolsmith/shapes/plain-skill/assets/SKILL-template.md) |
| `toolsmith/agent` | toolsmith | evidence-workflow / workflow | [Agent Skill](../vendor/bmad/skills/toolsmith/bmad-toolsmith/shapes/agent/assets/SKILL-template.md) |
| `toolsmith/rendered-skill` | toolsmith | evidence-workflow / workflow | [Rendered Skill](../vendor/bmad/skills/toolsmith/bmad-toolsmith/shapes/rendered/assets/SKILL-template.md) |
| `toolsmith/memory-agent` | toolsmith | evidence-workflow / workflow | [Memory Agent](../vendor/bmad/skills/toolsmith/bmad-toolsmith/shapes/memory-agent/assets/SKILL-template-bootloader.md) |
| `toolsmith/module` | toolsmith | evidence-workflow / workflow | [Module Metadata](../vendor/bmad/skills/toolsmith/bmad-toolsmith/shapes/module/assets/record-bmod-template.toml) |
| `dev/change-proposal` | dev | scaffold / template | [Change Proposal](../vendor/openspec/schemas/spec-driven/templates/proposal.md) |
| `dev/spec-delta` | dev | scaffold / template | [Specification Delta](../vendor/openspec/schemas/spec-driven/templates/spec.md) |
| `dev/change-design` | dev | scaffold / template | [Change Design](../vendor/openspec/schemas/spec-driven/templates/design.md) |
| `dev/change-tasks` | dev | scaffold / template | [Change Tasks](../vendor/openspec/schemas/spec-driven/templates/tasks.md) |
| `dev/anti-slop-audit` | dev | evidence-workflow / workflow | [Anti-Slop Audit Report](../vendor/anti-slop/skills/antislop/SKILL.md) |
| `dev/measured-design-spec` | dev | evidence-workflow / workflow | [Measured Design System Spec](../vendor/anti-slop/skills/antislop-pixel/SKILL.md) |
| `dev/anti-slop-delivery-gate` | dev | evidence-workflow / workflow | [Anti-Slop Delivery Gate Report](../vendor/anti-slop/skills/antislop/SKILL.md) |
| `dev/project-context` | dev | evidence-workflow / workflow | [Project Context (AGENTS.md)](../vendor/bmad/skills/method/bmad-project-context/SKILL.md) |
| `dev/quick-spec` | dev | evidence-workflow / workflow | [Quick Implementation Specification](../vendor/bmad/skills/method/bmad-agent-dev/references/spec.md) |
| `dev/build-result` | dev | evidence-workflow / workflow | [Build and Acceptance Result](../vendor/bmad/skills/method/bmad-agent-dev/references/finalize.md) |
| `dev/code-review-report` | dev | evidence-workflow / workflow | [Code Review Report](../vendor/bmad/skills/method/bmad-code-review/workflow.md) |
| `dev/retrospective` | dev | evidence-workflow / workflow | [Delivery Retrospective](../vendor/bmad/skills/method/bmad-retrospective/workflow.md) |
| `dev/brainstorm-ideas` | dev | evidence-workflow / workflow | [Brainstorming Ideas Record](../vendor/bmad/skills/core-tools/bmad-brainstorming/SKILL.md) |
| `dev/idea-forge` | dev | evidence-workflow / workflow | [Idea Pressure-test Record](../vendor/bmad/skills/core-tools/bmad-forge-idea/SKILL.md) |
| `dev/elicitation-review` | dev | evidence-workflow / workflow | [Advanced Elicitation Review](../vendor/bmad/skills/core-tools/bmad-advanced-elicitation/SKILL.md) |
| `dev/distilled-notes` | dev | evidence-workflow / workflow | [Distilled Source Notes](../vendor/bmad/skills/core-tools/bmad-distill/SKILL.md) |
| `dev/party-record` | dev | evidence-workflow / workflow | [Multi-perspective Discussion Record](../vendor/bmad/skills/core-tools/bmad-party-mode/SKILL.md) |
| `founder/company-record` | founder | evidence-workflow / workflow | [Company Working Record](../vendor/bmad/skills/founder/bmad-founder-agent-advisor/SKILL.md) |
| `founder/numbers-report` | founder | evidence-workflow / workflow | [Founder Numbers Report](../vendor/bmad/skills/founder/bmad-founder-agent-advisor/references/numbers.md) |
| `creative/creative-record` | creative | evidence-workflow / workflow | [Creative Working Record](../vendor/bmad/skills/creative/bmad-creative-agent-director/SKILL.md) |
| `creative/voice-bible` | creative | evidence-workflow / workflow | [Voice Guide / Voice Bible](../vendor/bmad/skills/creative/bmad-creative-agent-director/assets/voice-bible-spec.md) |
| `toolsmith/eval-report` | toolsmith | evidence-workflow / workflow | [Skill Evaluation Report](../vendor/bmad/skills/toolsmith/bmad-eval/SKILL.md) |

## Method catalogs (preserved as data; 295 upstream rows)

| Catalog file | Rows |
| --- | ---: |
| [methods.csv](../vendor/bmad/skills/core-tools/bmad-advanced-elicitation/assets/methods.csv) | 48 |
| [brain-methods.csv](../vendor/bmad/skills/core-tools/bmad-brainstorming/assets/brain-methods.csv) | 108 |
| [methods-character.csv](../vendor/bmad/skills/creative/bmad-creative-agent-director/doc-templates/methods-character.csv) | 10 |
| [methods-design-thinking.csv](../vendor/bmad/skills/creative/bmad-creative-agent-director/doc-templates/methods-design-thinking.csv) | 30 |
| [methods-innovation.csv](../vendor/bmad/skills/creative/bmad-creative-agent-director/doc-templates/methods-innovation.csv) | 20 |
| [methods-presentation.csv](../vendor/bmad/skills/creative/bmad-creative-agent-director/doc-templates/methods-presentation.csv) | 8 |
| [methods-problem-solving.csv](../vendor/bmad/skills/creative/bmad-creative-agent-director/doc-templates/methods-problem-solving.csv) | 30 |
| [methods-story.csv](../vendor/bmad/skills/creative/bmad-creative-agent-director/doc-templates/methods-story.csv) | 25 |
| [methods-talk.csv](../vendor/bmad/skills/creative/bmad-creative-agent-director/doc-templates/methods-talk.csv) | 8 |
| [methods-world.csv](../vendor/bmad/skills/creative/bmad-creative-agent-director/doc-templates/methods-world.csv) | 8 |

## Native runtime helpers

All helper entries listed in the catalog refer to actual shipped source files. These resources are conditional; they are not installer-time script execution. BMAD uses Python/uv PEP723 scripts, with shared YAML/TOML parsing and Jinja rendering; OpenSpec schema and change mechanics retain the actual engine or a validated compatible adapter; Anti-Slop uses optional Python contrast/pixel tooling. Test-only code and third-party tools do not run merely because an entry is selected.

| Capability | Helper source |
| --- | --- |
| `bmad` | [bmod_utils.py](../vendor/bmad/skills/core-tools/bmad/scripts/bmod_utils.py), [config_utils.py](../vendor/bmad/skills/core-tools/bmad/scripts/config_utils.py), [detect_env.py](../vendor/bmad/skills/core-tools/bmad/scripts/detect_env.py), [frontmatter.py](../vendor/bmad/skills/core-tools/bmad/scripts/frontmatter.py), [knowledge.py](../vendor/bmad/skills/core-tools/bmad/scripts/knowledge.py), [list_templates.py](../vendor/bmad/skills/core-tools/bmad/scripts/list_templates.py), [migrate_v6.py](../vendor/bmad/skills/core-tools/bmad/scripts/migrate_v6.py), [modules.py](../vendor/bmad/skills/core-tools/bmad/scripts/modules.py), [render_skill.py](../vendor/bmad/skills/core-tools/bmad/scripts/render_skill.py), [resolve_config.py](../vendor/bmad/skills/core-tools/bmad/scripts/resolve_config.py), [resolve_customization.py](../vendor/bmad/skills/core-tools/bmad/scripts/resolve_customization.py), [roster.py](../vendor/bmad/skills/core-tools/bmad/scripts/roster.py), [setup.py](../vendor/bmad/skills/core-tools/bmad/scripts/setup.py), [setup_check.py](../vendor/bmad/skills/core-tools/bmad/scripts/setup_check.py), [stamp_release.py](../vendor/bmad/skills/core-tools/bmad/scripts/stamp_release.py), [startup_check.py](../vendor/bmad/skills/core-tools/bmad/scripts/startup_check.py), [validate_manifests.py](../vendor/bmad/skills/core-tools/bmad/scripts/validate_manifests.py) |
| `bmad-advanced-elicitation` | [pick_methods.py](../vendor/bmad/skills/core-tools/bmad-advanced-elicitation/scripts/pick_methods.py) |
| `bmad-brainstorming` | [brain.py](../vendor/bmad/skills/core-tools/bmad-brainstorming/scripts/brain.py), [frontmatter.py](../vendor/bmad/skills/core-tools/bmad-brainstorming/scripts/frontmatter.py), [ideas.py](../vendor/bmad/skills/core-tools/bmad-brainstorming/scripts/ideas.py) |
| `bmad-customize` | [frontmatter.py](../vendor/bmad/skills/core-tools/bmad-customize/scripts/frontmatter.py), [list_customizable_skills.py](../vendor/bmad/skills/core-tools/bmad-customize/scripts/list_customizable_skills.py) |
| `bmad-deep-recon` | [frontmatter.py](../vendor/bmad/skills/core-tools/bmad-deep-recon/scripts/frontmatter.py), [recon_kit.py](../vendor/bmad/skills/core-tools/bmad-deep-recon/scripts/recon_kit.py) |
| `bmad-distill` | [frontmatter.py](../vendor/bmad/skills/core-tools/bmad-distill/scripts/frontmatter.py), [set_frontmatter.py](../vendor/bmad/skills/core-tools/bmad-distill/scripts/set_frontmatter.py) |
| `bmad-facilitate` | [frontmatter.py](../vendor/bmad/skills/core-tools/bmad-facilitate/scripts/frontmatter.py), [progress.py](../vendor/bmad/skills/core-tools/bmad-facilitate/scripts/progress.py) |
| `bmad-forge-idea` | [resolve_personas.py](../vendor/bmad/skills/core-tools/bmad-forge-idea/scripts/resolve_personas.py) |
| `bmad-party-mode` | [party_memory.py](../vendor/bmad/skills/core-tools/bmad-party-mode/scripts/party_memory.py), [resolve_party.py](../vendor/bmad/skills/core-tools/bmad-party-mode/scripts/resolve_party.py) |
| `bmad-shard-pro` | [frontmatter.py](../vendor/bmad/skills/core-tools/bmad-shard-pro/scripts/frontmatter.py), [shard_tool.py](../vendor/bmad/skills/core-tools/bmad-shard-pro/scripts/shard_tool.py) |
| `bmad-creative-agent-director` | [creative_lint.py](../vendor/bmad/skills/creative/bmad-creative-agent-director/scripts/creative_lint.py), [frontmatter.py](../vendor/bmad/skills/creative/bmad-creative-agent-director/scripts/frontmatter.py) |
| `bmad-founder-agent-advisor` | [founder_numbers.py](../vendor/bmad/skills/founder/bmad-founder-agent-advisor/scripts/founder_numbers.py) |
| `bmad-agent-po` | [frontmatter.py](../vendor/bmad/skills/method/bmad-agent-po/scripts/frontmatter.py), [memlog.py](../vendor/bmad/skills/method/bmad-agent-po/scripts/memlog.py), [read_store.py](../vendor/bmad/skills/method/bmad-agent-po/scripts/read_store.py) |
| `bmad-code-review` | [stage_review.py](../vendor/bmad/skills/method/bmad-code-review/scripts/stage_review.py) |
| `bmod-method` | [frontmatter.py](../vendor/bmad/skills/method/bmod-method/scripts/frontmatter.py), [tickets.py](../vendor/bmad/skills/method/bmod-method/scripts/tickets.py) |
| `bmad-eval` | [aggregate_benchmark.py](../vendor/bmad/skills/toolsmith/bmad-eval/scripts/aggregate_benchmark.py), [convert_cases.py](../vendor/bmad/skills/toolsmith/bmad-eval/scripts/convert_cases.py), [customization.py](../vendor/bmad/skills/toolsmith/bmad-eval/scripts/customization.py), [eval_common.py](../vendor/bmad/skills/toolsmith/bmad-eval/scripts/eval_common.py), [frontmatter.py](../vendor/bmad/skills/toolsmith/bmad-eval/scripts/frontmatter.py), [grade_evals.py](../vendor/bmad/skills/toolsmith/bmad-eval/scripts/grade_evals.py), [run_evals.py](../vendor/bmad/skills/toolsmith/bmad-eval/scripts/run_evals.py), [run_matrix.py](../vendor/bmad/skills/toolsmith/bmad-eval/scripts/run_matrix.py), [run_triggers.py](../vendor/bmad/skills/toolsmith/bmad-eval/scripts/run_triggers.py) |
| `bmad-toolsmith` | [check_skill.py](../vendor/bmad/skills/toolsmith/bmad-toolsmith/scripts/check_skill.py), [cut_check.py](../vendor/bmad/skills/toolsmith/bmad-toolsmith/scripts/cut_check.py), [digest_logs.py](../vendor/bmad/skills/toolsmith/bmad-toolsmith/scripts/digest_logs.py), [frontmatter.py](../vendor/bmad/skills/toolsmith/bmad-toolsmith/scripts/frontmatter.py), [prepass.py](../vendor/bmad/skills/toolsmith/bmad-toolsmith/scripts/prepass.py), [registry.py](../vendor/bmad/skills/toolsmith/bmad-toolsmith/scripts/registry.py) |
| `antislop-pixel` | [requirements.txt](../vendor/anti-slop/skills/antislop-pixel/requirements.txt), [capture.py](../vendor/anti-slop/skills/antislop-pixel/scripts/capture.py), [diff.py](../vendor/anti-slop/skills/antislop-pixel/scripts/diff.py), [doctor.py](../vendor/anti-slop/skills/antislop-pixel/scripts/doctor.py), [freeze.py](../vendor/anti-slop/skills/antislop-pixel/scripts/freeze.py), [gate.py](../vendor/anti-slop/skills/antislop-pixel/scripts/gate.py), [measure.py](../vendor/anti-slop/skills/antislop-pixel/scripts/measure.py), [record.py](../vendor/anti-slop/skills/antislop-pixel/scripts/record.py), [render.py](../vendor/anti-slop/skills/antislop-pixel/scripts/render.py), [shots.py](../vendor/anti-slop/skills/antislop-pixel/scripts/shots.py), [spec.py](../vendor/anti-slop/skills/antislop-pixel/scripts/spec.py) |
| `antislop-human` | [contrast-check.py](../vendor/anti-slop/skills/antislop-human/contrast-check.py), [contrast-mcp.py](../vendor/anti-slop/skills/antislop-human/contrast-mcp.py) |

## Compatibility

`bmad-build` and `bmad-build-auto` are still-shipped, deprecated entrypoints for `bmad-agent-dev` interactive/direct or autonomous respectively. Do not install them as duplicate skills. The older removed names are retained in `lib/catalog.json` as provenance for explicit migration, not as separate active duplicate workflows.

- [vendor/bmad/skills/core-tools/bmod-core-tools/retired.toml](../vendor/bmad/skills/core-tools/bmod-core-tools/retired.toml): 14 retired names; `bmad-help` → `bmad`.
- [vendor/bmad/skills/creative/bmad-creative-agent-director/retired.toml](../vendor/bmad/skills/creative/bmad-creative-agent-director/retired.toml): 11 retired names.
- [vendor/bmad/skills/founder/bmad-founder-agent-advisor/retired.toml](../vendor/bmad/skills/founder/bmad-founder-agent-advisor/retired.toml): 1 retired names.
- [vendor/bmad/skills/method/bmod-method/retired.toml](../vendor/bmad/skills/method/bmod-method/retired.toml): 66 retired names; `bmad-ticket` → `bmad-agent-po`, `bmad-checkpoint-preview` → `bmad-walkthrough`.
- [vendor/bmad/skills/toolsmith/bmod-toolsmith/retired.toml](../vendor/bmad/skills/toolsmith/bmod-toolsmith/retired.toml): 4 retired names; `bmad-eval-runner` → `bmad-eval`.

## Source provenance

- BMAD v7.3.0, main `2047f07bc848a1f92fa28790237092cf3d260427`. MIT license; independent branding.
- OpenSpec v2.4.2, main `4f1cfc7be541eb04ecb11f4356d2642bdf6c9d17`. MIT.
- Anti-Slop v4.1.6, `1ca0be186298224655aa68d71b5f53f13c301e8c`. MIT and included third-party notices.

The catalog is machine-readable at `lib/catalog.json`. This matrix is a capability and provenance inventory, not a claim every upstream host, workflow or helper has been executed.

