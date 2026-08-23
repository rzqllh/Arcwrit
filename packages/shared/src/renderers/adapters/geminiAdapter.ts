import { BasicBuildPack, ProBuildPack } from "../../schema/buildPack";
import { BuildPackAdapter } from "./types";

export const geminiAdapter: BuildPackAdapter = {
  id: "gemini",
  name: "Gemini CLI / Antigravity",
  targetFilename: "GEMINI.md",
  render(pack: BasicBuildPack | ProBuildPack): string {
    const lines: string[] = [];

    lines.push(`# GEMINI.md — ${pack.brief.proposedSolution}`);
    lines.push("");
    lines.push("## System & Project Instructions");
    lines.push(`You are developing **${pack.brief.proposedSolution}**.`);
    lines.push(`- **Problem:** ${pack.brief.problem}`);
    lines.push(`- **Target User:** ${pack.brief.targetUser}`);
    lines.push(`- **Primary Milestone:** ${pack.brief.firstSuccessAction}`);
    lines.push("");

    lines.push("## Architecture & Tech Stack");
    for (const stack of pack.recommendedStack) {
      lines.push(`- **${stack.technology}**: ${stack.purpose} (${stack.rationale})`);
    }
    lines.push("");

    lines.push("## Project Constraints & Guidelines");
    for (const p of pack.projectInstructions.principles) {
      lines.push(`- ${p}`);
    }
    lines.push("- Maintain canonical IDs across code comments, tests, and documentation.");
    lines.push("- Respect project boundaries; do not invent features outside approved MVP scope.");
    lines.push("");

    lines.push("## Scope Constraints");
    lines.push("### Allowed Features (In Scope)");
    for (const item of pack.scope.inScope) {
      lines.push(`- ${item}`);
    }
    lines.push("");
    lines.push("### Explicit Exclusions (Out of Scope)");
    for (const item of pack.scope.outOfScope) {
      lines.push(`- ${item}`);
    }
    lines.push("");

    lines.push("## Verification Protocol");
    lines.push("Run all verification steps prior to reporting task completion:");
    for (const cmd of pack.projectInstructions.verificationCommands) {
      lines.push(`\`\`\`bash\n${cmd}\n\`\`\``);
    }
    lines.push("");

    return lines.join("\n").trim() + "\n";
  },
  files(pack: BasicBuildPack | ProBuildPack): Record<string, string> {
    return {
      "GEMINI.md": this.render(pack),
    };
  },
};
