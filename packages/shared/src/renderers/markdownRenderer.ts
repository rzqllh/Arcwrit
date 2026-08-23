import {
  BasicBuildPack,
  BlueprintNode,
  ProBuildPack,
} from "../schema/buildPack";

function formatDecisionState(state: string): string {
  switch (state) {
    case "confirmed":
      return "✅ [CONFIRMED]";
    case "assumed":
      return "⚠️ [ASSUMED]";
    case "unresolved":
      return "❓ [UNRESOLVED]";
    default:
      return `[${state.toUpperCase()}]`;
  }
}

export function renderBuildPackToMarkdown(
  pack: BasicBuildPack | ProBuildPack,
): string {
  const lines: string[] = [];

  // Title & Metadata
  lines.push(`# Build Pack: ${pack.brief.proposedSolution}`);
  lines.push("");
  lines.push(`- **Level:** ${pack.meta.packLevel.toUpperCase()}`);
  lines.push(`- **Schema Version:** ${pack.meta.schemaVersion}`);
  lines.push("");
  lines.push("---");
  lines.push("");

  // 1. Product Brief
  lines.push("## 1. Product Brief");
  lines.push("");
  lines.push(`### Problem`);
  lines.push(pack.brief.problem);
  lines.push("");
  lines.push(`### Target User`);
  lines.push(pack.brief.targetUser);
  lines.push("");
  lines.push(`### Proposed Solution`);
  lines.push(pack.brief.proposedSolution);
  lines.push("");
  lines.push(`### First-Success Action`);
  lines.push(pack.brief.firstSuccessAction);
  lines.push("");

  // Pro Deep PRD
  if (pack.meta.packLevel === "pro") {
    const pro = pack as ProBuildPack;
    if (pro.brief.deepPrd) {
      lines.push("### Detailed PRD");
      lines.push(pro.brief.deepPrd);
      lines.push("");
    }
  }

  // 2. Scope Boundaries
  lines.push("## 2. Scope Boundaries");
  lines.push("");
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

  // 3. Recommended Tech Stack
  lines.push("## 3. Recommended Tech Stack");
  lines.push("");
  for (const stack of pack.recommendedStack) {
    lines.push(`### ${stack.technology}`);
    lines.push(`- **Purpose:** ${stack.purpose}`);
    lines.push(`- **Rationale:** ${stack.rationale}`);
    lines.push("");
  }

  // 4. Product Blueprint Hierarchy
  lines.push("## 4. Product Blueprint");
  lines.push("");
  // Group nodes by parentId
  const rootNodes = pack.blueprint.nodes.filter((n) => !n.parentId);
  const childrenMap = new Map<string, BlueprintNode[]>();
  for (const node of pack.blueprint.nodes) {
    if (node.parentId) {
      const existing = childrenMap.get(node.parentId) || [];
      existing.push(node);
      childrenMap.set(node.parentId, existing);
    }
  }

  function printNodeTree(node: BlueprintNode, depth: number) {
    const indent = "  ".repeat(depth);
    const status = formatDecisionState(node.decisionState);
    const priority = `[${node.priority.toUpperCase()}]`;
    const typeLabel = node.type.toUpperCase();
    lines.push(
      `${indent}- **${typeLabel}: ${node.title}** ${priority} ${status}`,
    );
    if (node.description) {
      lines.push(`${indent}  _${node.description}_`);
    }
    const children = childrenMap.get(node.id) || [];
    for (const child of children) {
      printNodeTree(child, depth + 1);
    }
  }

  for (const root of rootNodes) {
    printNodeTree(root, 0);
  }
  lines.push("");

  // 5. Data Model
  lines.push("## 5. Data Model");
  lines.push("");
  lines.push("### Entities");
  for (const entity of pack.dataModel.entities) {
    lines.push(`#### ${entity.name}`);
    lines.push(entity.description);
    lines.push("");
  }

  lines.push("### Relationships");
  for (const rel of pack.dataModel.relationships) {
    lines.push(`- **${rel.fromEntity}** -> **${rel.toEntity}** (${rel.type.replace(/_/g, " ")})`);
  }
  lines.push("");

  // 6. Delivery Plan & Implementation Tasks
  lines.push("## 6. Delivery Plan & Tasks");
  lines.push("");
  for (const phase of pack.delivery.phases) {
    lines.push(`### ${phase.name}`);
    lines.push(phase.description);
    lines.push("");

    const phaseTasks = pack.delivery.tasks.filter((t) => t.phaseId === phase.id);
    for (const task of phaseTasks) {
      lines.push(`#### [${task.id}] ${task.title}`);
      lines.push(task.description);
      lines.push("");
      lines.push(`**Acceptance Criteria:**`);
      for (const ac of task.acceptanceCriteria) {
        lines.push(`- [ ] ${ac.statement}`);
      }
      lines.push("");
      lines.push(`**Source Feature Refs:** \`${task.sourceRequirementRefs.join(", ")}\``);
      lines.push("");
    }
  }

  // 7. Project Instructions & Agent Guidelines
  lines.push("## 7. Project Instructions");
  lines.push("");
  lines.push("### Core Principles");
  for (const principle of pack.projectInstructions.principles) {
    lines.push(`- ${principle}`);
  }
  lines.push("");
  lines.push("### Scope Boundaries");
  for (const boundary of pack.projectInstructions.scopeBoundaries) {
    lines.push(`- ${boundary}`);
  }
  lines.push("");
  lines.push("### Verification Commands");
  for (const cmd of pack.projectInstructions.verificationCommands) {
    lines.push(`\`\`\`bash\n${cmd}\n\`\`\``);
  }
  lines.push("");

  // 8. Decision Register & Unresolved Gaps
  lines.push("## 8. Decision Register");
  lines.push("");
  lines.push("### Decisions");
  for (const dec of pack.decisionRegister) {
    const status = formatDecisionState(dec.state);
    const rawVal = "selectedValue" in dec ? dec.selectedValue : "Belum ditentukan";
    const value =
      typeof rawVal === "object" && rawVal !== null
        ? JSON.stringify(rawVal)
        : String(rawVal ?? "N/A");
    lines.push(`- **[${dec.id}] ${dec.topic}:** ${value} ${status}`);
  }
  lines.push("");

  if (pack.unresolved.length > 0) {
    lines.push("### Unresolved Gaps");
    for (const item of pack.unresolved) {
      lines.push(`- ❓ **[${item.id}] ${item.topic}:** ${item.reason}`);
    }
    lines.push("");
  }

  return lines.join("\n").trim() + "\n";
}
