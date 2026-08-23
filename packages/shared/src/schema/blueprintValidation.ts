import { z } from "zod";
import { blueprintDependencySchema, blueprintNodeSchema } from "./buildPack";

type Node = z.infer<typeof blueprintNodeSchema>;
type Dependency = z.infer<typeof blueprintDependencySchema>;

export interface BlueprintValidationContext {
  sourceAnswerIds: readonly string[];
}

const validParentTypes: Record<
  Exclude<Node["type"], "product">,
  Node["type"]
> = {
  module: "product",
  feature: "module",
  subfeature: "feature",
};

export function validateBlueprint(
  nodes: readonly Node[],
  dependencies: readonly Dependency[],
  context: BlueprintValidationContext,
) {
  const errors: string[] = [];
  const productNodes = nodes.filter((node) => node.type === "product");

  if (productNodes.length !== 1) {
    errors.push(
      `Expected exactly 1 product node, found ${productNodes.length}`,
    );
  }

  const nodeMap = new Map<string, Node>();
  const duplicateIds = new Set<string>();

  for (const node of nodes) {
    if (nodeMap.has(node.id) && !duplicateIds.has(node.id)) {
      errors.push(`Duplicate node ID found: ${node.id}`);
      duplicateIds.add(node.id);
    }
    nodeMap.set(node.id, node);
  }

  const sourceAnswerIds = new Set(context.sourceAnswerIds);

  for (const node of nodes) {
    if (node.type === "product") {
      if (node.parentId !== null) {
        errors.push(`Product node ${node.id} should not have a parent`);
      }
    } else if (!node.parentId) {
      errors.push(`Node ${node.id} of type ${node.type} must have a parent`);
    } else {
      const parent = nodeMap.get(node.parentId);
      if (!parent) {
        errors.push(
          `Node ${node.id} references missing parent ${node.parentId}`,
        );
      } else if (parent.type !== validParentTypes[node.type]) {
        errors.push(
          `Invalid hierarchy: ${node.type} node ${node.id} cannot have ${parent.type} parent`,
        );
      }
    }

    for (const dependencyId of node.dependencyIds) {
      if (!nodeMap.has(dependencyId)) {
        errors.push(
          `Node ${node.id} references missing dependency ${dependencyId}`,
        );
      }
    }

    for (const sourceAnswerId of node.sourceAnswerIds) {
      if (!sourceAnswerIds.has(sourceAnswerId)) {
        errors.push(
          `Node ${node.id} references missing source answer ${sourceAnswerId}`,
        );
      }
    }
  }

  for (const dependency of dependencies) {
    if (!nodeMap.has(dependency.fromId)) {
      errors.push(`Dependency fromId ${dependency.fromId} is missing in nodes`);
    }
    if (!nodeMap.has(dependency.toId)) {
      errors.push(`Dependency toId ${dependency.toId} is missing in nodes`);
    }
  }

  const graph = new Map<string, string[]>(nodes.map((node) => [node.id, []]));

  for (const node of nodes) {
    graph
      .get(node.id)
      ?.push(...node.dependencyIds.filter((id) => nodeMap.has(id)));
  }
  for (const dependency of dependencies) {
    if (nodeMap.has(dependency.toId)) {
      graph.get(dependency.fromId)?.push(dependency.toId);
    }
  }

  const visited = new Set<string>();
  const recursionStack = new Set<string>();

  function hasCycle(nodeId: string): boolean {
    if (recursionStack.has(nodeId)) {
      return true;
    }
    if (visited.has(nodeId)) {
      return false;
    }

    visited.add(nodeId);
    recursionStack.add(nodeId);

    for (const neighbor of graph.get(nodeId) ?? []) {
      if (hasCycle(neighbor)) {
        return true;
      }
    }

    recursionStack.delete(nodeId);
    return false;
  }

  for (const node of nodes) {
    if (hasCycle(node.id)) {
      errors.push(`Dependency cycle detected involving node ${node.id}`);
      break;
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
