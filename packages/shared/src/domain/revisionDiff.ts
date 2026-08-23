import { BasicBuildPack, ProBuildPack } from "../schema/buildPack";

export interface RevisionDiff {
  summary: string;
  changedSections: string[];
  addedNodes: string[];
  removedNodes: string[];
  addedTasks: string[];
  removedTasks: string[];
  addedEntities: string[];
  removedEntities: string[];
}

export function computeRevisionDiff(
  fromPack: BasicBuildPack | ProBuildPack,
  toPack: BasicBuildPack | ProBuildPack,
): RevisionDiff {
  const fromNodes = new Set(fromPack.blueprint.nodes.map((n) => n.title));
  const toNodes = new Set(toPack.blueprint.nodes.map((n) => n.title));

  const addedNodes: string[] = [];
  const removedNodes: string[] = [];

  for (const n of toNodes) {
    if (!fromNodes.has(n)) addedNodes.push(n);
  }
  for (const n of fromNodes) {
    if (!toNodes.has(n)) removedNodes.push(n);
  }

  const fromTasks = new Set(fromPack.delivery.tasks.map((t) => t.title));
  const toTasks = new Set(toPack.delivery.tasks.map((t) => t.title));

  const addedTasks: string[] = [];
  const removedTasks: string[] = [];

  for (const t of toTasks) {
    if (!fromTasks.has(t)) addedTasks.push(t);
  }
  for (const t of fromTasks) {
    if (!toTasks.has(t)) removedTasks.push(t);
  }

  const fromEntities = new Set(fromPack.dataModel.entities.map((e) => e.name));
  const toEntities = new Set(toPack.dataModel.entities.map((e) => e.name));

  const addedEntities: string[] = [];
  const removedEntities: string[] = [];

  for (const e of toEntities) {
    if (!fromEntities.has(e)) addedEntities.push(e);
  }
  for (const e of fromEntities) {
    if (!toEntities.has(e)) removedEntities.push(e);
  }

  const changedSections: string[] = [];
  if (fromPack.brief.problem !== toPack.brief.problem || fromPack.brief.proposedSolution !== toPack.brief.proposedSolution) {
    changedSections.push("Brief");
  }
  if (addedNodes.length > 0 || removedNodes.length > 0) {
    changedSections.push("Blueprint");
  }
  if (addedTasks.length > 0 || removedTasks.length > 0) {
    changedSections.push("Delivery");
  }
  if (addedEntities.length > 0 || removedEntities.length > 0) {
    changedSections.push("DataModel");
  }

  const summary = `Perubahan: ${addedNodes.length} node blueprint ditambah, ${removedNodes.length} node dihapus, ${addedTasks.length} tugas delivery baru, ${addedEntities.length} entitas data baru.`;

  return {
    summary,
    changedSections,
    addedNodes,
    removedNodes,
    addedTasks,
    removedTasks,
    addedEntities,
    removedEntities,
  };
}
