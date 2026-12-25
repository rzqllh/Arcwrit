# Arcwrit compatibility contract

Arcwrit is the new product name, not a second workflow toolkit. The package remains private (no npm publication). The same public GitHub repository was renamed to `rzqllh/Arcwrit`; the former `rzqllh/Rangkai` URL redirects to it. Use `github:rzqllh/Arcwrit` for new installations.

| Identifier | Treatment |
|---|---|
| Product name and package metadata | Arcwrit, private package `arcwrit` v0.1.1 |
| Installation command | `arcwrit` is canonical; `rangkai` is an alias of the same executable |
| Direct programmatic/legacy bin path | `bin/rangkai.mjs` forwards exports and CLI execution to `bin/arcwrit.mjs` |
| 17 discovery IDs and their routing | Keep `rangkai`, `rangkai-*` unchanged; descriptions and headings identify Arcwrit |
| Installer ownership protocol | Keep schema 1, owner `rangkai-skills`, `.rangkai-install.json`, sibling `rangkai-resources`, and existing locking paths |
| Project decision state and runtime state | Keep `.rangkai/decisions.json`, existing state revision/history, OpenSpec runtime and synchronization paths |
| Existing generated documents | Leave unchanged; new drafts identify Arcwrit |
| Original source archive names/credit | Historical evidence and license attribution remain as originally recorded |
| BMAD, OpenSpec, Anti-Slop vendor content | Byte-identical; no changes to source, credit, or upstream runtime |

For an existing project/global installation, use `arcwrit update` for the same scope and agent selection. The ownership manifest records the new package version in its original schema. Status and uninstall keep working with the original IDs and marker. Existing conflicts, edited files, shared-root checks and rollback protections are unchanged. Removing a skills installation never removes user decisions or unrelated skills.

## Installed skill IDs

Arcwrit is the product and command name. The following exact identifiers remain unchanged so installed skills, saved prompts, user preferences, and existing project state continue to work. Ask your assistant for Arcwrit naturally; if it requires an explicit skill selection, use the corresponding ID below. These are technical compatibility identifiers, not product names.

| Workflow | Installed ID |
| --- | --- |
| Start or resume | `rangkai` |
| Discovery | `rangkai-discovery` |
| Research | `rangkai-research` |
| Facilitation | `rangkai-facilitate` |
| Documents | `rangkai-documents` |
| Change management | `rangkai-change` |
| Architecture | `rangkai-architecture` |
| Design | `rangkai-design` |
| Tasks | `rangkai-tasks` |
| Development | `rangkai-dev` |
| Review | `rangkai-review` |
| Pixel comparison | `rangkai-pixel` |
| Archive | `rangkai-archive` |
| Project context | `rangkai-context` |
| Founder | `rangkai-founder` |
| Creative | `rangkai-creative` |
| Toolsmith | `rangkai-toolsmith` |
