# Arcwrit user guide

Arcwrit installs reusable skills for your AI assistant. The installer is not the tool that writes your plans, documents or code; your assistant uses the skills in the context of your project.

## Choose your starting point

For a new project, invoke `rangkai` and say:

> Start a new mobile reading app. Help clarify the first version and recommend only the documents needed to build it.

For an existing project:

> Continue this repository. Inspect the current implementation and documents first. Recommend a change proposal and implementation tasks for adding offline reading. Do not replace working documents.

For either request, the assistant can recommend artifacts and explain why. Confirm Generate or Skip separately. For example, you might choose a product brief and PRD now, skip a pitch deck, and revisit architecture once the scope is clear. Generated documents are drafts until reviewed. Existing files and unsolved decisions are not silently overwritten or marked confirmed.

## Select a document or workflow

The installed catalog contains templates and workflow references with source provenance. Examples of actual document IDs:

| Artifact | Catalog ID |
| --- | --- |
| Product brief | `dev/brief` |
| Business requirements document | `dev/brd` |
| Epic PRD | `dev/prd-epic` |
| Architecture spine | `dev/arch-spine` |
| API design | `dev/api-design` |
| Design direction | `dev/design-direction` |
| Decision record | `dev/decision-record` |
| Migration plan | `dev/migration-plan` |
| Customer interview script | `founder/customer-interview-script` |
| Launch plan | `founder/launch-plan` |

You do not have to remember these IDs. Describe the artifact you need and the assistant can list the relevant options. For the complete catalog, see [lib/catalog.json](../lib/catalog.json) and the [capability matrix](capability-matrix.md).

You can invoke one skill directly instead of starting the whole workflow:

| Stable skill ID | Use it to |
| --- | --- |
| `rangkai` | Choose a workflow, onboard, resume or check progress |
| `rangkai-discovery` | Clarify goals, scope and product needs |
| `rangkai-research` | Gather evidence and technical/domain research |
| `rangkai-facilitate` | Interview, clarify and discuss decisions |
| `rangkai-documents` | Select, generate, compare or audit documents |
| `rangkai-change` | Propose, update, apply or track changes |
| `rangkai-architecture` | Define interfaces and architecture |
| `rangkai-design` | Design UX/UI and improve design quality |
| `rangkai-tasks` | Break work into implementable tasks |
| `rangkai-dev` | Implement and prevent regressions |
| `rangkai-review` | Review and validate with actual evidence |
| `rangkai-pixel` | Optional visual comparison and pixel workflows |
| `rangkai-archive` | Synchronize and archive specifications |
| `rangkai-context` | Maintain state, context and decision history |
| `rangkai-founder` | Optional business and founder workflows |
| `rangkai-creative` | Optional creative workshops |
| `rangkai-toolsmith` | Optional skill and workflow authoring |

For example:

> Use rangkai-documents to review the existing PRD. Ask only questions needed to clarify the release scope. Keep open issues pending and propose a revision rather than replacing it.

If you decide differently later, ask the assistant to compare the previous decision and new requirement. Make it a standing revision or a scoped exception, with history preserved. It can recommend a third option. Existing exceptions stay effective until explicitly revised or withdrawn in that scope.

## Installation reference

Use Node.js 22.20+ and npm/npx. Arcwrit installs files into the selected agent's conventional discovery path. Shared paths are deduplicated. Some assistants may also discover a shared path; installation does not change their project configurations.

| Agent | `--agents` ID |
| --- | --- |
| Universal (.agents) | `agents` |
| Codex | `codex` |
| Antigravity | `antigravity` |
| OpenCode | `opencode` |
| Claude Code | `claude` |
| Cursor | `cursor` |
| Cline | `cline` |
| Gemini CLI | `gemini` |
| Amp | `amp` |
| Hermes Agent | `hermes` |
| GitHub Copilot | `copilot` |
| Kimi Code | `kimi` |
| DeepSeek Harness | `deepseek` |
| Muse Code | `muse` |
| Kilo Code | `kilo` |
| Qoder | `qoder` |
| Pi | `pi` |
| Qwen Code | `qwen` |

These are the exact installer targets. An agent must actually support the corresponding installed skill discovery path. Every host's model behavior has not been independently verified; check the skills menu after restarting your assistant if needed.

Choose scope:

- **Project:** installs inside your current project directory.
- **Global:** installs in user-level discovery paths for reuse; it is not a system-wide program installation.

Interactive install:

```sh
npx --yes --package=github:rzqllh/Arcwrit#master arcwrit install
```

In a non-interactive terminal, specify both scope and agents (comma-separated). Preview without writing:

```sh
npx --yes --package=github:rzqllh/Arcwrit#master arcwrit install --scope global --agents codex,gemini --dry-run
```

Install, update, check and uninstall using the same scope and agents. For example:

```sh
npx --yes --package=github:rzqllh/Arcwrit#master arcwrit install --scope project --agents codex
npx --yes --package=github:rzqllh/Arcwrit#master arcwrit update --scope project --agents codex
npx --yes --package=github:rzqllh/Arcwrit#master arcwrit status --scope project --agents codex
npx --yes --package=github:rzqllh/Arcwrit#master arcwrit uninstall --scope project --agents codex
```

The installer protects unrelated and locally edited files; conflicts are reported rather than silently overwritten. Uninstall removes managed skill and resource files, not your project's decision history or generated documents. Update installs the version of the package you request, not an additional updater.

For reproducible installations, replace `#master` with a verified commit SHA. Older pre-rebrand revisions use their original `rangkai` command. You can also use an actual local package built with `npm pack`:

```sh
npx --offline --yes --package=/absolute/path/to/arcwrit-0.1.1.tgz arcwrit install --scope project --agents codex
```

For the exact compatibility identifiers and old installations, see the [rebranding contract](rebranding.md).

## What is required during development?

The skills use your assistant and project files. There is no required Arcwrit server or account. Standard workflows can operate without running a separate workflow CLI. Optional OpenSpec runtime, Python, visual capture and other upstream helpers may require their documented dependencies; missing tools are reported rather than automatically installed. Arcwrit does not grant external service access or make an unrun test pass.

See [skill routing](skill-routing.md), [capability matrix](capability-matrix.md) and [upstream notices](../THIRD_PARTY_NOTICES.md) for the implementation details and credits.
