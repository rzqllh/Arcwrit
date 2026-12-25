# Internal specification engine

The project skills own the human workflow. Their private helper uses the pinned
OpenSpec 2.4.2 source commit `4f1cfc7be541eb04ecb11f4356d2642bdf6c9d17`, credited
in the vendor license. There is no separate OpenSpec command the user must learn.
The helper returns JSON results, not free-form instructions to execute.

## Invoke from a skill

Import `runOpenSpec` from `lib/openspec-helper.mjs` or pass one JSON object on
standard input to that file with Node. Supply the actual project directory in
`projectRoot`. Use the installed resource path instead of assuming a global
OpenSpec binary. The returned `ok`, `exitCode`, `code`, `data`, `stdout`,
and `stderr` distinguish successful work from failures.

| Capability | Internal request operations |
| --- | --- |
| Root discovery, setup, diagnostics and context export | `init`, `context`, `doctor`, `context.export` |
| Discover existing specs/changes and inspect progress | `list`, `show`, `status` |
| Obtain dependency-ordered artifact instructions and templates | `instructions.create`, `instructions.artifact`, `templates` |
| Generate change, obtain task/apply instructions, review lifecycle actions | `change.create`, `instructions.apply`, `instructions.archive`, `lifecycle.actions` |
| Discover and validate schema overrides, fork and create custom schemas | `schema.list`, `schema.which`, `schema.validate`, `schema.fork`, `schema.init` |
| Validate specification, change or batch | `validate` |
| Inspect and selectively synchronize delta specs before archival | `delta.preview`, `delta.sync` |
| Archive implemented changes and reviewed ordered batches | `archive`, `archive.bulk` |
| Centralized planning roots and checkout bindings | `store.list`, `store.doctor`, `store.setup`, `store.register`, `store.bind`, `store.unbind`, `store.unregister`, `store.remove` |
| Imported, pinned and locally extracted workflow presets | `preset.add`, `preset.update`, `preset.extract` |
| Multi-repository worksets | `workset.list`, `workset.create`, `workset.remove`, `workset.open` |
| Isolated engine configuration | `config.list`, `config.get`, `config.set`, `config.unset`, `config.reset` |

Example requests (each is a separate call):

```json
{"projectRoot":"/path/to/project","operation":"init","confirmed":true,"language":"Bahasa Indonesia"}
{"projectRoot":"/path/to/project","operation":"change.create","change":"reader-resume","confirmed":true}
{"projectRoot":"/path/to/project","operation":"status","change":"reader-resume"}
{"projectRoot":"/path/to/project","operation":"instructions.artifact","change":"reader-resume","artifact":"proposal"}
{"projectRoot":"/path/to/project","operation":"delta.preview","change":"reader-resume","strict":true,"capabilities":["reader"]}
```

The skill should write the actual artifacts and code, check the result against
acceptance criteria, run tests, and tick completed tasks only after evidence.
Use the returned `reviewToken` with the identical capability selection and
`confirmed: true` for `delta.sync`. Its token binds the target bytes, source
bytes and metadata. A stale token is rejected; it is not permission to overwrite
later edits. The pinned parser, spec builder and validator preserve structural
requirements, scenario-loss safeguards, line endings and declared retirement.
Review delta previews before allowing deletion; retirement additionally requires
`deleteConfirmed: true`.

An ordinary archive needs `confirmed: true` and `verified: true` after checking
actual implementation evidence; the engine's apply state must not be blocked
or have unfinished tracked tasks. An intentionally exceptional archive has to
declare an explicit skip-specs reason; it is never reported as verified work.
Batch archival receives change names in the reviewed order and stops on the
first failure, returning completed and pending entries.

## Scope and safety

- The helper accepts typed operations, not arbitrary arguments or shell commands.
- A centralized root outside the project needs the precise approved root for
  writes. External stores and destructive operations have explicit approval flags.
- A remote preset action requires explicit network approval; normal requests
  disable git network protocols and disable telemetry/update checks.
- The engine has isolated configuration/data roots, and does not replace an
  existing independent OpenSpec installation.
- Project initialization creates the planning data tree, not redundant upstream
  tool-specific skills. Installation/update of the merged skills belongs to the
  Arcwrit installer. Upstream UI, feedback submission, completions and interactive
  CLI conveniences remain source references rather than competing user workflows.
- The upstream source tree, schema files, role prompts and license are preserved.
  The helper uses compiled engine modules for data operations, not a second parser.

## Build provenance

The frozen pnpm lockfile is the production dependency authority. The distribution
ships an engine compiled directly with the locked TypeScript compiler, plus a
deterministic USTAR/gzip regular-file dependency archive and SHA-256 manifest.
No upstream lifecycle scripts are needed or run. The installer verifies and
extracts the archive so runtime commands need no npm fetch or upstream CLI install.

The fixture suite exercises the real engine for change lifecycle, dependency
graph, strict validation, checked-task archive guard, selective synchronization,
stale-review refusal, schema fork, scenario-loss prevention and shared planning
roots. It does not claim that every upstream interactive editor integration,
remote-preset provider, or every upstream test case was executed.
