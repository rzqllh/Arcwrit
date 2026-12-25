# Skill routing and provenance

Arcwrit preserves installed discovery identifiers, listed in the [compatibility reference](rebranding.md#installed-skill-ids). The canonical legacy alias table lives in the [routing reference](../skills/rangkai/references/routing.md) so installed hosts can route requests without registering duplicate vendor skills. The package's only discoverable skills are its independently written wrappers.

Each skill's SKILL.md points to the specific pinned source methods, complete rulebooks, techniques, templates, helpers, and supporting implementation. Core workflows share project context and document selection; optional modules are available on demand. Local references are retained outside skill discovery; they are not automatically run or promoted to instructions. Original licenses and trademark notices remain in vendor trees. Vendor source pins and provenance are documented in PLAN.md.

Presence of a skill and a reference path demonstrates routing/source coverage, not executed runtime parity. External trackers, platform bridges, Python helpers, OpenSpec store/schema mechanics, optional pixel processing and model-dependent evaluation require separately observed verification; unavailable dependencies are reported honestly. No mandatory CLI during everyday skill use.
