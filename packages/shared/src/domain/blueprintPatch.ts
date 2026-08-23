import { z } from "zod";
import { validateBlueprint } from "../schema/blueprintValidation";
import {
  blueprintDependencySchema,
  blueprintNodeSchema,
} from "../schema/buildPack";
import { BlueprintPatchOp } from "../schema/planning";

type Node = z.infer<typeof blueprintNodeSchema>;
type Dependency = z.infer<typeof blueprintDependencySchema>;

export function applyBlueprintPatch(
  nodes: readonly Node[],
  dependencies: readonly Dependency[],
  operations: readonly BlueprintPatchOp[],
): { nodes: Node[]; dependencies: Dependency[] } {
  let nextNodes = [...nodes];
  let nextDeps = [...dependencies];

  for (const op of operations) {
    if (op.op === "addNode") {
      if (nextNodes.some((n) => n.id === op.node.id)) {
        throw new Error(`Duplicate node ID: ${op.node.id}`);
      }
      nextNodes.push(op.node);
    } else if (op.op === "updateNode") {
      const targetIndex = nextNodes.findIndex((n) => n.id === op.nodeId);
      if (targetIndex === -1) {
        throw new Error(`Node not found: ${op.nodeId}`);
      }
      const existing = nextNodes[targetIndex];
      nextNodes[targetIndex] = {
        ...existing,
        ...op.changes,
        updatedAt: new Date().toISOString(),
      };
    } else if (op.op === "moveNode") {
      const targetIndex = nextNodes.findIndex((n) => n.id === op.nodeId);
      if (targetIndex === -1) {
        throw new Error(`Node not found: ${op.nodeId}`);
      }
      const existing = nextNodes[targetIndex];
      nextNodes[targetIndex] = {
        ...existing,
        parentId: op.newParentId,
        updatedAt: new Date().toISOString(),
      };
    } else if (op.op === "removeNode") {
      const target = nextNodes.find((n) => n.id === op.nodeId);
      if (!target) {
        throw new Error(`Node not found: ${op.nodeId}`);
      }
      if (target.type === "product") {
        throw new Error("Cannot remove product root node");
      }

      // Collect target and all recursive descendants
      const removedIds = new Set<string>([op.nodeId]);
      let addedMore = true;
      while (addedMore) {
        addedMore = false;
        for (const n of nextNodes) {
          if (n.parentId && removedIds.has(n.parentId) && !removedIds.has(n.id)) {
            removedIds.add(n.id);
            addedMore = true;
          }
        }
      }

      nextNodes = nextNodes.filter((n) => !removedIds.has(n.id));
      nextDeps = nextDeps.filter(
        (d) => !removedIds.has(d.fromId) && !removedIds.has(d.toId),
      );
    } else if (op.op === "addDependency") {
      const alreadyExists = nextDeps.some(
        (d) => d.fromId === op.dependency.fromId && d.toId === op.dependency.toId,
      );
      if (!alreadyExists) {
        nextDeps.push(op.dependency);
      }
    } else if (op.op === "removeDependency") {
      nextDeps = nextDeps.filter(
        (d) => !(d.fromId === op.fromId && d.toId === op.toId),
      );
    }
  }

  const allAnswerIds = Array.from(
    new Set(nextNodes.flatMap((n) => n.sourceAnswerIds)),
  );
  const validation = validateBlueprint(nextNodes, nextDeps, {
    sourceAnswerIds: allAnswerIds,
  });

  if (!validation.valid) {
    throw new Error(`Invalid blueprint patch: ${validation.errors.join("; ")}`);
  }

  return { nodes: nextNodes, dependencies: nextDeps };
}
