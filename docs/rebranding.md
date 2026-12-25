# Arcwrit compatibility contract

Arcwrit is the new product name, not a second workflow toolkit. The public package is still private (no npm publication), and the GitHub installation source remains `github:rzqllh/Rangkai` until a separately authorized repository rename.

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
