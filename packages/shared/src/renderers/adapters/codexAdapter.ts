import { BasicBuildPack, ProBuildPack } from "../../schema/buildPack";
import { BuildPackAdapter } from "./types";

export const codexAdapter: BuildPackAdapter = {
  id: "codex",
  name: "Codex (OpenAI)",
  targetFilename: "AGENTS.md",
  render(pack: BasicBuildPack | ProBuildPack): string {
    const lines: string[] = [];

    lines.push(`# AGENTS.md — ${pack.brief.proposedSolution}`);
    lines.push("");
    lines.push("## Project Context & Overview");
    lines.push(`- **Problem:** ${pack.brief.problem}`);
    lines.push(`- **Target User:** ${pack.brief.targetUser}`);
    lines.push(`- **First-Success Action:** ${pack.brief.firstSuccessAction}`);
    lines.push("");

    lines.push("## Core Engineering Principles");
    for (const p of pack.projectInstructions.principles) {
      lines.push(`- ${p}`);
    }
    lines.push("- Inspect the existing repository structure and tests before modifying files.");
    lines.push("- Preserve canonical requirement IDs and task associations.");
    lines.push("- Keep changes minimal, coherent, and verified.");
    lines.push("");

    lines.push("## Scope Boundaries");
    lines.push("### In Scope");
    for (const item of pack.scope.inScope) {
      lines.push(`- ${item}`);
    }
    lines.push("");
    lines.push("### Out of Scope");
    for (const item of pack.scope.outOfScope) {
      lines.push(`- ${item}`);
    }
    lines.push("");

    lines.push("## Verification Commands");
    lines.push("Always run and verify these commands before marking any task complete:");
    for (const cmd of pack.projectInstructions.verificationCommands) {
      lines.push(`\`\`\`bash\n${cmd}\n\`\`\``);
    }
    lines.push("");

    lines.push("## Document Map");
    lines.push("- `product/product-brief.md`: Problem statement and target user");
    lines.push("- `engineering/architecture.md`: Recommended stack and tech choices");
    lines.push("- `engineering/data-model.md`: Domain entities and relationships");
    lines.push("- `delivery/tasks.md`: Ordered implementation tasks and acceptance criteria");
    lines.push("");

    return lines.join("\n").trim() + "\n";
  },
  files(pack: BasicBuildPack | ProBuildPack): Record<string, string> {
    const taskLines: string[] = [];
    taskLines.push(`# Delivery Tasks — ${pack.brief.proposedSolution}`);
    taskLines.push("");

    for (const phase of pack.delivery.phases) {
      taskLines.push(`## ${phase.name}`);
      taskLines.push(phase.description);
      taskLines.push("");

      const phaseTasks = pack.delivery.tasks.filter((t) => t.phaseId === phase.id);
      for (const t of phaseTasks) {
        taskLines.push(`### [${t.id}] ${t.title}`);
        taskLines.push(t.description);
        taskLines.push("");
        taskLines.push("**Acceptance Criteria:**");
        for (const ac of t.acceptanceCriteria) {
          taskLines.push(`- [ ] ${ac.statement}`);
        }
        taskLines.push("");
        taskLines.push(`**Source Feature Refs:** \`${t.sourceRequirementRefs.join(", ")}\``);
        taskLines.push("");
      }
    }

    return {
      "AGENTS.md": this.render(pack),
      "delivery/tasks.md": taskLines.join("\n").trim() + "\n",
    };
  },
};
