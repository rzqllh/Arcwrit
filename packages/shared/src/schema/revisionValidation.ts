import { BasicBuildPack, ProBuildPack } from "./buildPack";

type BlueprintNode = (
  BasicBuildPack | ProBuildPack
)["blueprint"]["nodes"][number];
type MutableRevisionType = Extract<
  RevisionChange["type"],
  "rename" | "edit" | "move"
>;

const nodeFields = [
  "id",
  "title",
  "description",
  "type",
  "decisionState",
  "priority",
  "deliveryPhase",
  "parentId",
  "dependencyIds",
  "sourceAnswerIds",
  "visibility",
  "createdAt",
  "updatedAt",
] as const satisfies readonly (keyof BlueprintNode)[];

const allowedFieldsByOperation: Readonly<
  Record<MutableRevisionType, readonly (keyof BlueprintNode)[]>
> = {
  rename: ["title", "updatedAt"],
  edit: [
    "description",
    "decisionState",
    "priority",
    "deliveryPhase",
    "dependencyIds",
    "sourceAnswerIds",
    "updatedAt",
  ],
  move: ["parentId", "updatedAt"],
};

function isStructurallyEqual(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (
    left === null ||
    right === null ||
    left === undefined ||
    right === undefined
  ) {
    return false;
  }
  if (Array.isArray(left) || Array.isArray(right)) {
    return (
      Array.isArray(left) &&
      Array.isArray(right) &&
      left.length === right.length &&
      left.every((value, index) => isStructurallyEqual(value, right[index]))
    );
  }
  if (typeof left === "object" && typeof right === "object") {
    const leftRecord = left as Record<string, unknown>;
    const rightRecord = right as Record<string, unknown>;
    const leftKeys = Object.keys(leftRecord).sort();
    const rightKeys = Object.keys(rightRecord).sort();
    return (
      leftKeys.length === rightKeys.length &&
      leftKeys.every(
        (key, index) =>
          key === rightKeys[index] &&
          isStructurallyEqual(leftRecord[key], rightRecord[key]),
      )
    );
  }
  return false;
}

export type RevisionChange =
  | { type: "add"; nodeId: string }
  | { type: "remove"; nodeId: string }
  | { type: "rename" | "edit" | "move"; nodeId: string };

export interface RevisionChangeSet {
  operations: readonly RevisionChange[];
}

export function validateStableIds(
  previousPack: BasicBuildPack | ProBuildPack,
  nextPack: BasicBuildPack | ProBuildPack,
  changeSet: RevisionChangeSet,
) {
  const errors: string[] = [];
  const previousNodes = new Map(
    previousPack.blueprint.nodes.map((node) => [node.id, node]),
  );
  const nextNodes = new Map(
    nextPack.blueprint.nodes.map((node) => [node.id, node]),
  );
  const operationsByNode = new Map<string, Set<RevisionChange["type"]>>();

  for (const operation of changeSet.operations) {
    const operationTypes = operationsByNode.get(operation.nodeId) ?? new Set();
    operationTypes.add(operation.type);
    operationsByNode.set(operation.nodeId, operationTypes);
  }

  for (const operation of changeSet.operations) {
    const existedBefore = previousNodes.has(operation.nodeId);
    const existsNext = nextNodes.has(operation.nodeId);

    if (operation.type === "add" && (existedBefore || !existsNext)) {
      errors.push(`Added node ${operation.nodeId} must use a new canonical ID`);
    }
    if (operation.type === "remove" && (!existedBefore || existsNext)) {
      errors.push(
        `Removed node ${operation.nodeId} does not match the revision state`,
      );
    }
    if (
      (operation.type === "rename" ||
        operation.type === "edit" ||
        operation.type === "move") &&
      (!existedBefore || !existsNext)
    ) {
      const label =
        operation.type === "rename"
          ? "Renamed"
          : operation.type === "move"
            ? "Moved"
            : "Edited";
      errors.push(
        `${label} node ${operation.nodeId} must preserve its canonical ID`,
      );
    }
  }

  for (const [id, nextNode] of nextNodes) {
    const previousNode = previousNodes.get(id);
    if (!previousNode) {
      if (!operationsByNode.get(id)?.has("add")) {
        errors.push(
          `Node ${id} was added but is not present in the revision change set`,
        );
      }
      continue;
    }

    if (previousNode.type !== nextNode.type) {
      errors.push(
        `Node ${id} changed type from ${previousNode.type} to ${nextNode.type}, which is invalid`,
      );
    }

    const allowedFields = new Set<keyof BlueprintNode>();
    const nodeOperations =
      operationsByNode.get(id) ?? new Set<RevisionChange["type"]>();
    for (const operationType of ["rename", "edit", "move"] as const) {
      if (nodeOperations.has(operationType)) {
        for (const field of allowedFieldsByOperation[operationType]) {
          allowedFields.add(field);
        }
      }
    }

    for (const field of nodeFields) {
      if (
        !isStructurallyEqual(previousNode[field], nextNode[field]) &&
        !allowedFields.has(field)
      ) {
        errors.push(
          `Node ${id} changed ${field} without a matching revision operation`,
        );
      }
    }
  }

  for (const id of previousNodes.keys()) {
    if (!nextNodes.has(id) && !operationsByNode.get(id)?.has("remove")) {
      errors.push(
        `Node ${id} was removed but is not present in the revision change set`,
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
