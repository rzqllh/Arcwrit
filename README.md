# Rangkai (working name)

A skills-first development toolkit: discover the problem, choose the documents
you need, make explicit decisions, and carry a change through implementation
and evidence-based review. No web app, required cloud account, or separate
workflow CLI.

## Install a local release

Node.js 22.20+ is required. From a project directory, use the packaged tarball
(the final npm name has not been decided):

```sh
npx --offline --package /absolute/path/to/rangkai-skills-0.1.0.tgz rangkai install --scope project --agents codex,gemini
```

Omit flags for terminal selection, use `--scope global` for reusable user-level
skills, and `--dry-run` to preview. Skills live in the selected agent's conventional
discovery directory. Supporting upstream resources live in a sibling directory,
outside skill discovery. Shared roots are deduplicated; installation refuses to
overwrite unowned or modified files. The same package provides `status`,
`update`, and `uninstall`; the update command only uses the package you invoke.

## Use in your AI agent

Start by invoking the **rangkai** skill in your agent, not a terminal command.
Say what you want to accomplish. Choose a fresh project or continue an
existing one, and pick which artifacts to generate or skip. You can also
invoke a specific skill directly:

| Skill | Purpose |
|---|---|
| rangkai-discovery | Clarify goals, context and scope |
| rangkai-research | Evidence and technical/domain research |
| rangkai-facilitate | Interviews, clarification, discussion |
| rangkai-documents | Select and generate development documents |
| rangkai-change | Propose, update, apply and track changes |
| rangkai-architecture | Architecture, interfaces and design decisions |
| rangkai-design | UX/UI and design quality |
| rangkai-tasks | Break changes into implementable tasks |
| rangkai-dev | Implementation and regression prevention |
| rangkai-review | Evidence-based review and validation |
| rangkai-pixel | Optional visual comparison and pixel workflows |
| rangkai-archive | Synchronize specifications and archive changes |
| rangkai-context | Project context, decision history and configuration |
| rangkai-founder | Optional founder/product research workflows |
| rangkai-creative | Optional creative workshops |
| rangkai-toolsmith | Optional custom skills and workflow tools |

The catalog enumerates specific artifacts and originating upstream capabilities.
A skipped document is not silently required. Confirmed decisions are different
from proposals; a later contradiction can lead to a standing revision or a
scoped exception, with history preserved. A standing revision leaves existing
scope exceptions effective and flags them for review; each remains until
explicitly revised or withdrawn in that scope. It is never necessary to
pre-decide every future scenario.

Repository and document edits are only performed within authorized project scope.
Optional Python helpers may require Python and specifically documented dependencies;
there is no automatic global installation. See the capability matrix and routing
documentation for exact reference and runtime coverage.

## Development and credits

`npm test` checks the installer, catalog and state helpers, capability routing,
and available integration fixtures. `npm pack` builds the local install archive.
This working candidate has not been published to npm.

[Upstream notices](THIRD_PARTY_NOTICES.md) ·
[Skill routing](docs/skill-routing.md) ·
[Capability matrix](docs/capability-matrix.md)
