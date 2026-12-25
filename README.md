# Arcwrit

Formerly Rangkai. The same skills, reference sources and project history, with a new name.

A skills-first development toolkit: discover the problem, choose the documents
you need, make explicit decisions, and carry a change through implementation
and evidence-based review. No web app, required cloud account, or separate
workflow CLI.

## Install from GitHub

Node.js 22.20+ (with npm/npx) is required. The default branch `master` is the rolling installation source. No npm registry
release or publishing step is required.

From your project directory, install for the agents you use:

```sh
npx --yes --package=github:rzqllh/Arcwrit#master arcwrit install --scope project --agents codex,gemini
```

For reusable user-level skills across projects, choose global installation:

```sh
npx --yes --package=github:rzqllh/Arcwrit#master arcwrit install --scope global --agents codex,gemini
```

Check installation status with the same scope and agent selection:

```sh
npx --yes --package=github:rzqllh/Arcwrit#master arcwrit status --scope project --agents codex,gemini
```

For reproducible installation, replace `#master` with the full commit SHA of a
verified Arcwrit revision. The following **pre-rebrand** pinned revision was tested
through direct GitHub installation and must use its original command:

```sh
npx --yes --package=github:rzqllh/Arcwrit#5e27b57873961da0ab9fead574b28980df6e21b6 rangkai install --scope project --agents codex,gemini
```

You can also install a locally packaged tarball without network access:

```sh
npx --offline --yes --package=/absolute/path/to/arcwrit-0.1.1.tgz arcwrit install --scope project --agents codex,gemini
```

Omit scope and agent flags for interactive terminal selection, and use
`--dry-run` to preview. Skills live in the selected agent's conventional
discovery directory. Supporting upstream resources live in a sibling directory,
outside skill discovery. Shared roots are deduplicated; installation refuses to
overwrite unowned or modified files. The same package provides `status`,
`update`, and `uninstall`; the update command only uses the package you invoke.

### Already using Rangkai?

Run an ordinary update using the new command for the same scope and agents:

```sh
npx --yes --package=github:rzqllh/Arcwrit#master arcwrit update --scope project --agents codex,gemini
```

The old `rangkai` command still works, both names use one installer, and no
second set of skills is registered. Existing `rangkai` skill IDs, ownership
manifest, resources and `.rangkai` decision files are intentionally retained.
User-created or modified files are not silently migrated, overwritten or deleted.
The former repository URL `github:rzqllh/Rangkai` redirects to `github:rzqllh/Arcwrit`.
Use the new URL for new commands and update remembered remotes when convenient.

## Use in your AI agent

Arcwrit is the toolkit name; start by invoking its **rangkai** skill ID in
your agent, not a terminal command. The stable discovery IDs below have not
changed, so existing workflows and saved instructions still work.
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
The package is private to prevent accidental npm publication; GitHub installation remains available.

[Upstream notices](THIRD_PARTY_NOTICES.md) ·
[Skill routing](docs/skill-routing.md) ·
[Capability matrix](docs/capability-matrix.md)
