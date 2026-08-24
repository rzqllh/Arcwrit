import { z } from "zod";
import { validateBlueprint } from "../schema/blueprintValidation";
import {
  BlueprintNode,
  blueprintDependencySchema,
  blueprintNodeSchema,
} from "../schema/buildPack";
import { BlueprintPatchOp } from "../schema/planning";

type Node = BlueprintNode;
type Dependency = z.infer<typeof blueprintDependencySchema>;

export function applyBlueprintPatch(
  nodes: readonly Node[],
  dependencies: readonly Dependency[],
  operations: readonly BlueprintPatchOp[],
): { nodes: Node[]; dependencies: Dependency[] } {
  let nextNodes = [...nodes];
  let nextDeps = [...dependencies];

  const rootProduct = nextNodes.find((n) => n.type === "product");
  const rootProductId = rootProduct?.id ?? null;

  for (const op of operations) {
    if (op.op === "addNode") {
      const existingIdx = nextNodes.findIndex((n) => n.id === op.node.id);
      const safeNode = { ...op.node };
      if (safeNode.type !== "product" && (!safeNode.parentId || !nextNodes.some((n) => n.id === safeNode.parentId))) {
        safeNode.parentId = rootProductId;
      }
      if (existingIdx !== -1) {
        nextNodes[existingIdx] = safeNode;
      } else {
        nextNodes.push(safeNode);
      }
    } else if (op.op === "updateNode") {
      const targetIndex = nextNodes.findIndex((n) => n.id === op.nodeId);
      if (targetIndex !== -1) {
        const existing = nextNodes[targetIndex];
        nextNodes[targetIndex] = {
          ...existing,
          ...op.changes,
          updatedAt: new Date().toISOString(),
        };
      }
    } else if (op.op === "moveNode") {
      const targetIndex = nextNodes.findIndex((n) => n.id === op.nodeId);
      if (targetIndex !== -1) {
        const existing = nextNodes[targetIndex];
        nextNodes[targetIndex] = {
          ...existing,
          parentId: op.newParentId,
          updatedAt: new Date().toISOString(),
        };
      }
    } else if (op.op === "removeNode") {
      const target = nextNodes.find((n) => n.id === op.nodeId);
      if (target && target.type !== "product") {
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
      }
    } else if (op.op === "addDependency") {
      const validFrom = nextNodes.some((n) => n.id === op.dependency.fromId);
      const validTo = nextNodes.some((n) => n.id === op.dependency.toId);
      if (validFrom && validTo) {
        const alreadyExists = nextDeps.some(
          (d) => d.fromId === op.dependency.fromId && d.toId === op.dependency.toId,
        );
        if (!alreadyExists) {
          nextDeps.push(op.dependency);
        }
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
    // If validation fails, return existing unmodified state safely
    return { nodes: [...nodes], dependencies: [...dependencies] };
  }

  return { nodes: nextNodes, dependencies: nextDeps };
}
