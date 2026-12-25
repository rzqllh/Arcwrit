# Arcwrit

**Turn ideas into buildable plans, one decision at a time.**

Arcwrit is a collection of development skills for AI coding assistants. Describe what you want to build, choose the documents you actually need, and carry those decisions from discovery to implementation and evidence-based review.

Use it for a small feature, a new product, or an existing codebase. You don't need to learn a separate workflow CLI, run a web server, or sign up for another cloud service. Your own assistant does the work in your project.

## Get started

**1. Install the skills.** Open a terminal with [Node.js](https://nodejs.org/) 22.20 or newer and npm/npx. Run this command from your project folder:

```sh
npx --yes --package=github:rzqllh/Arcwrit#master arcwrit install
```

Choose **project** to install for this project, or **global** to reuse the skills across projects. Choose your AI assistant from the interactive list.

Prefer an explicit command? For example, install for Codex and Gemini CLI:

```sh
npx --yes --package=github:rzqllh/Arcwrit#master arcwrit install --scope project --agents codex,gemini
```

**2. Open your AI assistant.** Reload the skills if needed, then invoke the installed `rangkai` skill. Arcwrit is the product name; `rangkai` remains the skill identifier for compatibility. Tell the assistant what you want in everyday language:

> Use the rangkai skill to help me plan a booking app. Start fresh. Recommend the documents I need, ask before generating each one, and keep the first release small.

**3. Choose what to generate.** The skill asks whether to start fresh or continue existing work, then recommends relevant artifacts. Choose Generate or Skip individually. Review drafts and resolve questions when they matter; an undecided item does not become a rule.

## What you can do

| Goal | Arcwrit workflow |
| --- | --- |
| Understand a product idea | Discovery, product brief, business case or customer research |
| Define what to build | Product requirements (PRD), specifications and acceptance criteria |
| Decide how to build it | Architecture, API design, design direction and decision records |
| Plan implementation | Change proposals, task breakdowns and incremental development |
| Improve an existing app | Inspect current code and documents, propose a targeted change, preserve existing work |
| Verify and finish | Code review, tests, UX checks, evidence and specification archive |

Optional workflows cover founder research, creative work, pixel comparisons and skill authoring. Use only the ones you need. See the [user guide](docs/user-guide.md) for actual skill IDs and supported document examples.

## How it works

- **Fresh or existing:** start a new project, or inspect the current work and continue without replacing valid documents.
- **Generate or skip:** choose deliverables individually instead of filling every template.
- **Decisions that can change:** distinguish confirmed decisions from proposals and unresolved choices. If a later request conflicts, compare alternatives and decide whether to revise the standing rule or make an exception for this scope.
- **One change at a time:** reuse the project's existing documents and link overlapping requirements instead of creating competing sources of truth.
- **Evidence before completion:** distinguish a draft, a test result, and a verified implementation. Optional helpers require their real tools and dependencies.

## Installation and compatibility

Arcwrit provides installation targets for Codex, Gemini CLI, Antigravity, OpenCode, Claude Code, Cursor, Cline, Amp, Hermes Agent, GitHub Copilot, Kimi Code, DeepSeek Harness, Muse Code, Kilo Code, Qoder, Pi, Qwen Code and the shared `.agents` convention. These are installer-supported discovery paths, not a claim that every assistant has been tested end to end. See the [agent and installer reference](docs/user-guide.md#installation-reference).

Use the CLI only to install, update, check status or uninstall skills. Normal development happens inside your assistant. The package is private to prevent accidental npm publication, but installable directly from this public GitHub repository. No separate npm registry release is required.

**Already using Rangkai?** Use the same scope and agent selection with the new command:

```sh
npx --yes --package=github:rzqllh/Arcwrit#master arcwrit update --scope project --agents codex,gemini
```

The old `rangkai` command, 17 skill IDs and existing project decisions remain compatible. Installations are not duplicated, and the former GitHub repository URL redirects here. See the [compatibility contract](docs/rebranding.md).

## Upstream credits

Arcwrit is an independent integration of [OpenSpec](https://github.com/Fission-AI/OpenSpec) for specification-driven changes, [BMAD-METHOD](https://github.com/bmad-code-org/BMAD-METHOD) for discovery and development workflows, and [Anti-Slop](https://github.com/miqdadbadjuber/anti-slop) for design, accessibility, copy and code quality. It is not endorsed by the upstream projects. Overlapping workflows share a single entrypoint; pinned upstream source, licensing and attribution are preserved.

[Source pins and license notices](THIRD_PARTY_NOTICES.md) · [Capability matrix](docs/capability-matrix.md) · [Skill routing](docs/skill-routing.md)

## Development

Run `npm test` to verify the installer, catalog, decision-state helpers and available native runtime fixtures. Run `npm pack` to build an installable local archive. Read the [implementation audit](docs/implementation-audit.md) for coverage and limits.
