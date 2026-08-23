import { BasicBuildPack, ProBuildPack } from "../../schema/buildPack";
import { BuildPackAdapter } from "./types";

export const claudeAdapter: BuildPackAdapter = {
  id: "claude",
  name: "Claude Code",
  targetFilename: "CLAUDE.md",
  render(pack: BasicBuildPack | ProBuildPack): string {
    const lines: string[] = [];

    lines.push(`# CLAUDE.md — ${pack.brief.proposedSolution}`);
    lines.push("");
    lines.push("## Summary & Purpose");
    lines.push(`Implementation guide for **${pack.brief.proposedSolution}**.`);
    lines.push(`- **Target User:** ${pack.brief.targetUser}`);
    lines.push(`- **Key Problem Solved:** ${pack.brief.problem}`);
    lines.push(`- **Core Success Metric:** ${pack.brief.firstSuccessAction}`);
    lines.push("");

    lines.push("## Workflow & Working Rules");
    for (const p of pack.projectInstructions.principles) {
      lines.push(`- ${p}`);
    }
    lines.push("- Maintain atomic commits matching conventional commit format.");
    lines.push("- Run full test suites before and after code changes.");
    lines.push("");

    lines.push("## Scope & Exclusions");
    lines.push("### Included");
    for (const item of pack.scope.inScope) {
      lines.push(`- ${item}`);
    }
    lines.push("");
    lines.push("### Excluded");
    for (const item of pack.scope.outOfScope) {
      lines.push(`- ${item}`);
    }
    lines.push("");

    lines.push("## Verification Commands");
    lines.push("Execute and verify clean exit status:");
    for (const cmd of pack.projectInstructions.verificationCommands) {
      lines.push(`\`\`\`bash\n${cmd}\n\`\`\``);
    }
    lines.push("");

    return lines.join("\n").trim() + "\n";
  },
  files(pack: BasicBuildPack | ProBuildPack): Record<string, string> {
    return {
      "CLAUDE.md": this.render(pack),
    };
  },
};
