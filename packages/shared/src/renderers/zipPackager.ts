import { BasicBuildPack, ProBuildPack } from "../schema/buildPack";
import { AdapterId, ALL_ADAPTERS } from "./adapters";
import { renderBuildPackToMarkdown } from "./markdownRenderer";

export interface ZipFileEntry {
  path: string;
  content: string;
}

export function generateZipFileStructure(
  pack: BasicBuildPack | ProBuildPack,
  preferredAdapterId: AdapterId = "gemini",
): ZipFileEntry[] {
  const entries: ZipFileEntry[] = [];
  const isPro = pack.meta.packLevel === "pro";
  const proPack = isPro ? (pack as ProBuildPack) : null;

  // 1. Root README.md
  entries.push({
    path: "README.md",
    content: renderBuildPackToMarkdown(pack),
  });

  // 2. Product Directory
  const briefMd = `# Product Brief — ${pack.brief.proposedSolution}

## Problem Statement
${pack.brief.problem}

## Target User
${pack.brief.targetUser}

## Proposed Solution
${pack.brief.proposedSolution}

## First-Success Milestone
${pack.brief.firstSuccessAction}
`;
  entries.push({ path: "product/product-brief.md", content: briefMd });

  // Decisions
  const decisionsMd = `# Decision Register — ${pack.brief.proposedSolution}

## Decisions
${pack.decisionRegister
  .map(
    (d) =>
      `- **[${d.id}] ${d.topic}:** ${
        "selectedValue" in d
          ? typeof d.selectedValue === "object"
            ? JSON.stringify(d.selectedValue)
            : String(d.selectedValue)
          : "N/A"
      } (${d.state.toUpperCase()})`,
  )
  .join("\n")}

${
  pack.unresolved.length > 0
    ? `## Unresolved Gaps\n${pack.unresolved
        .map((u) => `- ❓ **[${u.id}] ${u.topic}:** ${u.reason}`)
        .join("\n")}`
    : ""
}
`;
  entries.push({ path: "product/decisions.md", content: decisionsMd });

  if (proPack && proPack.brief.deepPrd) {
    entries.push({
      path: "product/prd.md",
      content: `# Detailed PRD — ${pack.brief.proposedSolution}\n\n${proPack.brief.deepPrd}\n`,
    });
  }
  if (proPack && proPack.glossary && proPack.glossary.length > 0) {
    entries.push({
      path: "product/glossary.md",
      content: `# Project Glossary\n\n${proPack.glossary
        .map((g) => `- **${g.term}:** ${g.definition}`)
        .join("\n")}\n`,
    });
  }

  // 3. Design Directory (Pro)
  if (proPack && proPack.journeys && proPack.journeys.length > 0) {
    const journeysMd = `# User Journeys\n\n${proPack.journeys
      .map(
        (j) =>
          `## ${j.name}\n${j.steps
            .map((s) => `- **${s.actor}:** ${s.action}${s.outcome ? ` -> ${s.outcome}` : ""}`)
            .join("\n")}`,
      )
      .join("\n\n")}\n`;
    entries.push({ path: "design/user-flows.md", content: journeysMd });
  }

  if (proPack && proPack.screens && proPack.screens.length > 0) {
    const screensMd = `# Screen Map & Behaviors\n\n${proPack.screens
      .map(
        (s) =>
          `## ${s.name}\n**Entities Used:** ${s.entitiesUsed.join(", ")}\n\n**Behaviors:**\n${s.behaviors
            .map((b) => `- **Trigger:** ${b.trigger} | **Outcome:** ${b.outcome}`)
            .join("\n")}`,
      )
      .join("\n\n")}\n`;
    entries.push({ path: "design/screens.md", content: screensMd });
  }

  // 4. Engineering Directory
  const archMd = `# Architecture & Tech Stack — ${pack.brief.proposedSolution}

## Recommended Stack
${pack.recommendedStack
  .map(
    (s) =>
      `### ${s.technology}\n- **Purpose:** ${s.purpose}\n- **Rationale:** ${s.rationale}\n`,
  )
  .join("\n")}
`;
  entries.push({ path: "engineering/architecture.md", content: archMd });

  const dataModelMd = `# Data Model — ${pack.brief.proposedSolution}

## Entities
${pack.dataModel.entities.map((e) => `### ${e.name}\n${e.description}\n`).join("\n")}

## Relationships
${pack.dataModel.relationships
  .map(
    (r) => `- **${r.fromEntity}** -> **${r.toEntity}** (${r.type.replace(/_/g, " ")})`,
  )
  .join("\n")}
`;
  entries.push({ path: "engineering/data-model.md", content: dataModelMd });

  if (proPack && proPack.apiContracts && proPack.apiContracts.length > 0) {
    entries.push({
      path: "engineering/api-contracts.md",
      content: `# API Contracts\n\n${proPack.apiContracts
        .map(
          (a) =>
            `### \`${a.method} ${a.endpoint}\`\n${a.description}\n**Permissions:** \`${a.permissions.join(", ")}\`\n`,
        )
        .join("\n")}`,
    });
  }

  // 5. Delivery Directory
  const phasesMd = `# Delivery Phases\n\n${pack.delivery.phases
    .map((p) => `## ${p.name}\n${p.description}\n`)
    .join("\n")}`;
  entries.push({ path: "delivery/phases.md", content: phasesMd });

  const tasksMd = `# Implementation Tasks\n\n${pack.delivery.tasks
    .map(
      (t) =>
        `### [${t.id}] ${t.title}\n${t.description}\n\n**Acceptance Criteria:**\n${t.acceptanceCriteria
          .map((a) => `- [ ] ${a.statement}`)
          .join("\n")}\n\n**Source Feature Refs:** \`${t.sourceRequirementRefs.join(", ")}\`\n`,
    )
    .join("\n")}`;
  entries.push({ path: "delivery/tasks.md", content: tasksMd });

  const progressMd = `# Delivery Progress Tracker\n\n${pack.delivery.tasks
    .map((t) => `- [ ] \`[${t.id}]\` ${t.title}`)
    .join("\n")}\n`;
  entries.push({ path: "delivery/progress.md", content: progressMd });

  // 6. Agent Adapters Directory
  const adapter = ALL_ADAPTERS[preferredAdapterId] || ALL_ADAPTERS.gemini;
  const adapterFiles = adapter.files(pack);
  for (const [filename, content] of Object.entries(adapterFiles)) {
    entries.push({ path: `agent/${filename}`, content });
  }

  // Also include root adapter file for direct project use
  entries.push({
    path: adapter.targetFilename,
    content: adapter.render(pack),
  });

  return entries;
}

// Deterministic CRC32 calculation
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c;
}

function crc32(buf: Uint8Array): number {
  let crc = -1;
  for (let i = 0; i < buf.length; i++) {
    crc = (crc >>> 8) ^ crcTable[(crc ^ buf[i]) & 0xff];
  }
  return (crc ^ -1) >>> 0;
}

export function createZipArchive(entries: ZipFileEntry[]): Uint8Array {
  const encoder = new TextEncoder();
  const fileRecords: {
    pathBytes: Uint8Array;
    contentBytes: Uint8Array;
    crc: number;
    offset: number;
  }[] = [];

  const chunks: Uint8Array[] = [];
  let currentOffset = 0;

  for (const entry of entries) {
    const pathBytes = encoder.encode(entry.path);
    const contentBytes = encoder.encode(entry.content);
    const crc = crc32(contentBytes);

    const localHeader = new Uint8Array(30 + pathBytes.length);
    const view = new DataView(localHeader.buffer);
    view.setUint32(0, 0x04034b50, true);
    view.setUint16(4, 20, true);
    view.setUint16(6, 0x0800, true);
    view.setUint16(8, 0, true);
    view.setUint16(10, 0, true);
    view.setUint16(12, 0, true);
    view.setUint32(14, crc, true);
    view.setUint32(18, contentBytes.length, true);
    view.setUint32(22, contentBytes.length, true);
    view.setUint16(26, pathBytes.length, true);
    view.setUint16(28, 0, true);
    localHeader.set(pathBytes, 30);

    chunks.push(localHeader);
    chunks.push(contentBytes);

    fileRecords.push({
      pathBytes,
      contentBytes,
      crc,
      offset: currentOffset,
    });

    currentOffset += localHeader.length + contentBytes.length;
  }

  const centralDirStart = currentOffset;
  let centralDirSize = 0;

  for (const record of fileRecords) {
    const centralHeader = new Uint8Array(46 + record.pathBytes.length);
    const view = new DataView(centralHeader.buffer);
    view.setUint32(0, 0x02014b50, true);
    view.setUint16(4, 20, true);
    view.setUint16(6, 20, true);
    view.setUint16(8, 0x0800, true);
    view.setUint16(10, 0, true);
    view.setUint16(12, 0, true);
    view.setUint16(14, 0, true);
    view.setUint32(16, record.crc, true);
    view.setUint32(20, record.contentBytes.length, true);
    view.setUint32(24, record.contentBytes.length, true);
    view.setUint16(28, record.pathBytes.length, true);
    view.setUint16(30, 0, true);
    view.setUint16(32, 0, true);
    view.setUint16(34, 0, true);
    view.setUint16(36, 0, true);
    view.setUint32(38, 0, true);
    view.setUint32(42, record.offset, true);
    centralHeader.set(record.pathBytes, 46);

    chunks.push(centralHeader);
    centralDirSize += centralHeader.length;
  }

  const eocd = new Uint8Array(22);
  const eocdView = new DataView(eocd.buffer);
  eocdView.setUint32(0, 0x06054b50, true);
  eocdView.setUint16(4, 0, true);
  eocdView.setUint16(6, 0, true);
  eocdView.setUint16(8, fileRecords.length, true);
  eocdView.setUint16(10, fileRecords.length, true);
  eocdView.setUint32(12, centralDirSize, true);
  eocdView.setUint32(16, centralDirStart, true);
  eocdView.setUint16(20, 0, true);
  chunks.push(eocd);

  const totalLength = chunks.reduce((acc, c) => acc + c.length, 0);
  const result = new Uint8Array(totalLength);
  let pos = 0;
  for (const chunk of chunks) {
    result.set(chunk, pos);
    pos += chunk.length;
  }
  return result;
}

