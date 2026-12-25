# Legacy invocation routes

This table is the canonical compatibility map for active upstream entrypoints and explicit migration aliases. Use the Arcwrit toolkit by invoking its stable `rangkai` skill ID; old upstream names are recognized as requested workflow modes, **not separately installed skills**. Slash command prefixes and host wrappers do not change the mapping. For slash commands and older aliases not listed, inspect the corresponding pinned BMAD retired.toml records or OpenSpec command surface; explain retirement and use a supported successor when appropriate, rather than claiming a removed flow remains active. The vendor source contains the complete original resources and its own licenses. Module bmod metadata and sample skills are inert, not installable entrypoints.

| Legacy entrypoint | Arcwrit skill ID | Pinned source path |
|---|---|---|
| antislop | rangkai-review | vendor/anti-slop/skills/antislop/SKILL.md |
| antislop-code | rangkai-review | vendor/anti-slop/skills/antislop-code/SKILL.md |
| antislop-copywriting | rangkai-review | vendor/anti-slop/skills/antislop-copywriting/SKILL.md |
| antislop-human | rangkai-review | vendor/anti-slop/skills/antislop-human/SKILL.md |
| antislop-layoutmobile | rangkai-review | vendor/anti-slop/skills/antislop-layoutmobile/SKILL.md |
| antislop-pixel | rangkai-pixel | vendor/anti-slop/skills/antislop-pixel/SKILL.md |
| antislop-ui | rangkai-review | vendor/anti-slop/skills/antislop-ui/SKILL.md |
| bmad | rangkai | vendor/bmad/skills/core-tools/bmad/SKILL.md |
| bmad-advanced-elicitation | rangkai-discovery | vendor/bmad/skills/core-tools/bmad-advanced-elicitation/SKILL.md |
| bmad-agent-analyst | rangkai-discovery | vendor/bmad/skills/method/bmad-agent-analyst/SKILL.md |
| bmad-agent-architect | rangkai-architecture | vendor/bmad/skills/method/bmad-agent-architect/SKILL.md |
| bmad-agent-dev | rangkai-dev | vendor/bmad/skills/method/bmad-agent-dev/SKILL.md |
| bmad-agent-pm | rangkai-change | vendor/bmad/skills/method/bmad-agent-pm/SKILL.md |
| bmad-agent-po | rangkai-tasks | vendor/bmad/skills/method/bmad-agent-po/SKILL.md |
| bmad-agent-ux-designer | rangkai-design | vendor/bmad/skills/method/bmad-agent-ux-designer/SKILL.md |
| bmad-brainstorming | rangkai-discovery | vendor/bmad/skills/core-tools/bmad-brainstorming/SKILL.md |
| bmad-build | rangkai-dev | vendor/bmad/skills/method/bmad-build/SKILL.md |
| bmad-build-auto | rangkai-dev | vendor/bmad/skills/method/bmad-build-auto/SKILL.md |
| bmad-checkpoint-preview | rangkai-dev | migration alias |
| bmad-code-review | rangkai-review | vendor/bmad/skills/method/bmad-code-review/SKILL.md |
| bmad-creative-agent-director | rangkai-creative | vendor/bmad/skills/creative/bmad-creative-agent-director/SKILL.md |
| bmad-customize | rangkai-context | vendor/bmad/skills/core-tools/bmad-customize/SKILL.md |
| bmad-deep-recon | rangkai-research | vendor/bmad/skills/core-tools/bmad-deep-recon/SKILL.md |
| bmad-distill | rangkai-research | vendor/bmad/skills/core-tools/bmad-distill/SKILL.md |
| bmad-eval | rangkai-toolsmith | vendor/bmad/skills/toolsmith/bmad-eval/SKILL.md |
| bmad-eval-runner | rangkai-toolsmith | migration alias |
| bmad-facilitate | rangkai-facilitate | vendor/bmad/skills/core-tools/bmad-facilitate/SKILL.md |
| bmad-forge-idea | rangkai-discovery | vendor/bmad/skills/core-tools/bmad-forge-idea/SKILL.md |
| bmad-founder-agent-advisor | rangkai-founder | vendor/bmad/skills/founder/bmad-founder-agent-advisor/SKILL.md |
| bmad-help | rangkai | migration alias |
| bmad-party-mode | rangkai-facilitate | vendor/bmad/skills/core-tools/bmad-party-mode/SKILL.md |
| bmad-project-context | rangkai-context | vendor/bmad/skills/method/bmad-project-context/SKILL.md |
| bmad-retrospective | rangkai-review | vendor/bmad/skills/method/bmad-retrospective/SKILL.md |
| bmad-review | rangkai-review | vendor/bmad/skills/core-tools/bmad-review/SKILL.md |
| bmad-shard-pro | rangkai-context | vendor/bmad/skills/core-tools/bmad-shard-pro/SKILL.md |
| bmad-ticket | rangkai-tasks | migration alias |
| bmad-toolsmith | rangkai-toolsmith | vendor/bmad/skills/toolsmith/bmad-toolsmith/SKILL.md |
| bmad-walkthrough | rangkai-dev | vendor/bmad/skills/method/bmad-walkthrough/SKILL.md |
| openspec | rangkai | vendor/openspec/skills/openspec/SKILL.md |
| openspec-apply-change | rangkai-dev | vendor/openspec/skills/openspec-apply-change/SKILL.md |
| openspec-archive-change | rangkai-archive | vendor/openspec/skills/openspec-archive-change/SKILL.md |
| openspec-bulk-archive-change | rangkai-archive | vendor/openspec/skills/openspec-bulk-archive-change/SKILL.md |
| openspec-continue-change | rangkai-change | vendor/openspec/skills/openspec-continue-change/SKILL.md |
| openspec-explore | rangkai-discovery | vendor/openspec/skills/openspec-explore/SKILL.md |
| openspec-ff-change | rangkai-change | vendor/openspec/skills/openspec-ff-change/SKILL.md |
| openspec-new-change | rangkai-change | vendor/openspec/skills/openspec-new-change/SKILL.md |
| openspec-onboard | rangkai | vendor/openspec/skills/openspec-onboard/SKILL.md |
| openspec-propose | rangkai-change | vendor/openspec/skills/openspec-propose/SKILL.md |
| openspec-sync-specs | rangkai-archive | vendor/openspec/skills/openspec-sync-specs/SKILL.md |
| openspec-update-change | rangkai-change | vendor/openspec/skills/openspec-update-change/SKILL.md |
| openspec-verify-change | rangkai-review | vendor/openspec/skills/openspec-verify-change/SKILL.md |

## Additional independent entrypoint

- rangkai-documents owns document selection, artifact aliases, templates, generation and decision-aware persistence. It is called by each domain workflow when the user requests an artifact. It is not a duplicate planning engine.
- For commands whose mode differs despite sharing a route (e.g., new/continue/fast-forward, bulk/archive/sync, low/medium/high review, build/auto, pixel screenshot/record/live), preserve the requested mode. Never collapse a specific request into generic help.
