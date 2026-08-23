import { describe, it, expect } from "vitest";
import { validateBlueprint } from "../schema/blueprintValidation";
import { validateTraceability } from "../schema/traceabilityValidation";
import { validateStableIds } from "../schema/revisionValidation";
import basicPack from "./fixtures/build-packs/basic.habit-tracker.pack.json";
import proPack from "./fixtures/build-packs/pro.ecommerce-pos.pack.json";
import { basicBuildPackSchema, proBuildPackSchema } from "../schema/buildPack";

const validBasicPack = basicBuildPackSchema.parse(basicPack);
const validProPack = proBuildPackSchema.parse(proPack);

describe("Blueprint Validation", () => {
  it("validates a correct blueprint", () => {
    const res = validateBlueprint(
      validBasicPack.blueprint.nodes,
      validBasicPack.blueprint.dependencies,
      { sourceAnswerIds: ["a1", "a2", "a3"] },
    );
    expect(res.valid).toBe(true);
    expect(res.errors).toHaveLength(0);
  });

  it("rejects multiple product nodes", () => {
    const nodes = [
      ...validBasicPack.blueprint.nodes,
      {
        ...validBasicPack.blueprint.nodes[0],
        id: "44444444-4444-4444-8444-444444444444",
        title: "Second Product",
      },
    ];
    const res = validateBlueprint(nodes, [], {
      sourceAnswerIds: ["a1", "a2", "a3"],
    });
    expect(res.valid).toBe(false);
    expect(res.errors).toContain("Expected exactly 1 product node, found 2");
  });

  it("detects dependency cycles", () => {
    const nodes = validBasicPack.blueprint.nodes;
    const dependencies: Parameters<typeof validateBlueprint>[1] = [
      {
        fromId: "33333333-3333-4333-8333-333333333333",
        toId: "22222222-2222-4222-8222-222222222222",
        type: "blocks",
      },
      {
        fromId: "22222222-2222-4222-8222-222222222222",
        toId: "33333333-3333-4333-8333-333333333333",
        type: "blocks",
      },
    ];
    const res = validateBlueprint(nodes, dependencies, {
      sourceAnswerIds: ["a1", "a2", "a3"],
    });
    expect(res.valid).toBe(false);
    expect(
      res.errors.some((e) => e.includes("Dependency cycle detected")),
    ).toBe(true);
  });

  it("rejects node dependency IDs that do not exist", () => {
    const nodes = structuredClone(validBasicPack.blueprint.nodes);
    nodes[2].dependencyIds = ["99999999-9999-4999-8999-999999999999"];

    const res = validateBlueprint(nodes, [], {
      sourceAnswerIds: ["a1", "a2", "a3"],
    });

    expect(res.errors).toContain(
      "Node 33333333-3333-4333-8333-333333333333 references missing dependency 99999999-9999-4999-8999-999999999999",
    );
  });

  it("rejects source-answer references outside the supplied context", () => {
    const res = validateBlueprint(validBasicPack.blueprint.nodes, [], {
      sourceAnswerIds: ["a1", "a2"],
    });

    expect(res.errors).toContain(
      "Node 33333333-3333-4333-8333-333333333333 references missing source answer a3",
    );
  });
});

describe("Traceability Validation", () => {
  it("validates traceability of basic pack", () => {
    const res = validateTraceability(validBasicPack);
    expect(res.valid).toBe(true);
  });

  it("detects unreferenced features", () => {
    const invalidPack = structuredClone(validBasicPack);
    invalidPack.blueprint.nodes.push({
      ...invalidPack.blueprint.nodes[2],
      id: "55555555-5555-4555-8555-555555555555",
      title: "Unreferenced Feature",
      sourceAnswerIds: [],
    });
    const res = validateTraceability(invalidPack);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes("has no associated tasks"))).toBe(
      true,
    );
  });

  it("detects undefined entities in screens for Pro pack", () => {
    const invalidProPack = structuredClone(validProPack);
    invalidProPack.screens = [
      {
        ...invalidProPack.screens[0],
        entitiesUsed: ["NonExistentEntity"],
      },
    ];
    const res = validateTraceability(invalidProPack);
    expect(res.valid).toBe(false);
    expect(
      res.errors.some((e) =>
        e.includes("uses undefined entity NonExistentEntity"),
      ),
    ).toBe(true);
  });

  it("rejects screen behaviors that reference undefined requirements", () => {
    const invalidProPack = structuredClone(validProPack);
    invalidProPack.screens[0].behaviors[0].sourceRequirementRefs.push(
      "req-missing",
    );

    expect(validateTraceability(invalidProPack).errors).toContain(
      "Screen behavior behavior-cash-checkout references undefined feature or requirement req-missing",
    );
  });

  it("rejects task source references that identify neither a feature nor a requirement", () => {
    const invalidPack = structuredClone(validProPack);
    invalidPack.delivery.tasks[0].sourceRequirementRefs.push(
      "req-does-not-exist",
    );

    const res = validateTraceability(invalidPack);

    expect(res.errors).toContain(
      "Task task-checkout references undefined feature or requirement req-does-not-exist",
    );
  });

  it("accepts a task source reference to a structured requirement", () => {
    const validPack = structuredClone(validProPack);
    validPack.delivery.tasks[0].sourceRequirementRefs.push(
      "req-cash-non-negative",
    );

    expect(validateTraceability(validPack).valid).toBe(true);
  });

  it("rejects requirement source references to undefined features", () => {
    const invalidPack = structuredClone(validProPack);
    invalidPack.businessRules[0].sourceFeatureIds.push(
      "99999999-9999-4999-8999-999999999999",
    );

    const res = validateTraceability(invalidPack);

    expect(res.errors).toContain(
      "Requirement req-cash-non-negative references undefined feature 99999999-9999-4999-8999-999999999999",
    );
  });

  it("rejects duplicate task and requirement IDs", () => {
    const invalidPack = structuredClone(validProPack);
    invalidPack.delivery.tasks.push({ ...invalidPack.delivery.tasks[0] });
    invalidPack.edgeCases.push({
      ...invalidPack.businessRules[0],
      title: "Duplicate requirement ID",
    });

    const res = validateTraceability(invalidPack);

    expect(res.errors).toContain("Duplicate task ID found: task-checkout");
    expect(res.errors).toContain(
      "Duplicate requirement ID found: req-cash-non-negative",
    );
  });

  it("rejects API contracts that reference undefined permissions", () => {
    const invalidPack = structuredClone(validProPack);
    invalidPack.apiContracts[0].permissions.push("pos:super-admin");

    const res = validateTraceability(invalidPack);

    expect(res.errors).toContain(
      "API /api/v1/checkout uses undefined permission pos:super-admin",
    );
  });

  it("rejects duplicate role IDs and permission IDs within a role", () => {
    const invalidPack = structuredClone(validProPack);
    invalidPack.permissions.push({ ...invalidPack.permissions[0] });
    invalidPack.permissions[0].permissionIds.push("pos:cashier");

    const res = validateTraceability(invalidPack);

    expect(res.errors).toContain("Duplicate role ID found: role-cashier");
    expect(res.errors).toContain(
      "Role role-cashier contains duplicate permission pos:cashier",
    );
  });

  it("detects structured selected values that contradict a confirmed decision", () => {
    const invalidPack = structuredClone(validProPack);
    invalidPack.decisionRegister = [
      {
        id: "decision-payment-mode",
        topic: "payment_mode",
        state: "confirmed",
        selectedValue: "cash",
        relatedSelections: [
          {
            sourceRef: "api:/api/v1/checkout",
            value: "card",
          },
        ],
      },
    ];

    const res = validateTraceability(invalidPack);

    expect(res.errors).toContain(
      "Confirmed decision decision-payment-mode is contradicted by api:/api/v1/checkout",
    );
  });

  it("detects confirmed decision contradictions in Basic packs", () => {
    const invalidPack = structuredClone(validBasicPack);
    invalidPack.decisionRegister = [
      {
        id: "decision-platform",
        topic: "platform",
        state: "confirmed",
        selectedValue: "web",
        relatedSelections: [{ sourceRef: "brief:platform", value: "native" }],
      },
    ];

    expect(validateTraceability(invalidPack).errors).toContain(
      "Confirmed decision decision-platform is contradicted by brief:platform",
    );
  });

  it("rejects duplicate delivery phase IDs and unknown task phases", () => {
    const invalidPack = structuredClone(validBasicPack);
    invalidPack.delivery.phases.push({ ...invalidPack.delivery.phases[0] });
    invalidPack.delivery.tasks[0].phaseId = "phase-missing";

    const res = validateTraceability(invalidPack);

    expect(res.errors).toContain("Duplicate delivery phase ID found: phase-1");
    expect(res.errors).toContain(
      "Task task-1 references undefined delivery phase phase-missing",
    );
  });

  it("rejects task dependencies with missing endpoints, self references, or duplicates", () => {
    const invalidPack = structuredClone(validProPack);
    invalidPack.delivery.taskDependencies = [
      { fromTaskId: "task-checkout", toTaskId: "task-missing" },
      { fromTaskId: "task-checkout", toTaskId: "task-checkout" },
      { fromTaskId: "task-checkout", toTaskId: "task-missing" },
    ];

    const res = validateTraceability(invalidPack);

    expect(res.errors).toContain(
      "Task dependency task-checkout -> task-missing references undefined task task-missing",
    );
    expect(res.errors).toContain(
      "Task dependency task-checkout -> task-checkout cannot be self-referential",
    );
    expect(res.errors).toContain(
      "Duplicate task dependency found: task-checkout -> task-missing",
    );
  });

  it("rejects cycles in Pro task dependencies", () => {
    const invalidPack = structuredClone(validProPack);
    invalidPack.delivery.tasks.push({
      ...invalidPack.delivery.tasks[0],
      id: "task-stock",
      title: "Build stock update",
    });
    invalidPack.delivery.taskDependencies = [
      { fromTaskId: "task-checkout", toTaskId: "task-stock" },
      { fromTaskId: "task-stock", toTaskId: "task-checkout" },
    ];

    expect(validateTraceability(invalidPack).errors).toContain(
      "Task dependency cycle detected involving task task-checkout",
    );
  });

  it("rejects readiness checks that reference undefined tasks", () => {
    const invalidPack = structuredClone(validProPack);
    invalidPack.delivery.readinessChecks[0].taskId = "task-missing";

    expect(validateTraceability(invalidPack).errors).toContain(
      "Readiness check ready-checkout-contract references undefined task task-missing",
    );
  });

  it("rejects a must-have feature scheduled only after the first delivery phase", () => {
    const invalidPack = structuredClone(validBasicPack);
    invalidPack.delivery.phases.push({
      id: "phase-2",
      name: "Phase 2 - Later",
      description: "Later delivery",
    });
    invalidPack.delivery.tasks[0].phaseId = "phase-2";

    const res = validateTraceability(invalidPack);

    expect(res.errors).toContain(
      "MVP node 33333333-3333-4333-8333-333333333333 (must) is scheduled only in later phases",
    );
  });
});

describe("Revision Validation", () => {
  it("passes when node IDs are preserved", () => {
    const nextPack = structuredClone(validBasicPack);
    const res = validateStableIds(validBasicPack, nextPack, { operations: [] });
    expect(res.valid).toBe(true);
  });

  it("fails when a node is removed without being recorded in changeSetRemovedIds", () => {
    const nextPack = structuredClone(validBasicPack);
    nextPack.blueprint.nodes = nextPack.blueprint.nodes.slice(0, 2);
    const res = validateStableIds(validBasicPack, nextPack, { operations: [] });
    expect(res.valid).toBe(false);
    expect(
      res.errors.some((e) =>
        e.includes("not present in the revision change set"),
      ),
    ).toBe(true);
  });

  it("accepts a declared removal", () => {
    const previousPack = structuredClone(validBasicPack);
    const nextPack = structuredClone(validBasicPack);
    const removedId = nextPack.blueprint.nodes[2].id;
    nextPack.blueprint.nodes = nextPack.blueprint.nodes.slice(0, 2);

    const res = validateStableIds(previousPack, nextPack, {
      operations: [{ type: "remove", nodeId: removedId }],
    });

    expect(res.valid).toBe(true);
  });

  it("accepts a declared new node with a new canonical ID", () => {
    const previousPack = structuredClone(validBasicPack);
    const nextPack = structuredClone(validBasicPack);
    const newNode = {
      ...nextPack.blueprint.nodes[2],
      id: "77777777-7777-4777-8777-777777777777",
      title: "View Habit Streak",
    };
    nextPack.blueprint.nodes.push(newNode);

    const res = validateStableIds(previousPack, nextPack, {
      operations: [{ type: "add", nodeId: newNode.id }],
    });

    expect(res.valid).toBe(true);
  });

  it("accepts a rename that preserves the canonical ID", () => {
    const previousPack = structuredClone(validBasicPack);
    const nextPack = structuredClone(validBasicPack);
    const renamedId = nextPack.blueprint.nodes[2].id;
    nextPack.blueprint.nodes[2].title = "Record Daily Habit";

    const res = validateStableIds(previousPack, nextPack, {
      operations: [{ type: "rename", nodeId: renamedId }],
    });

    expect(res.valid).toBe(true);
  });

  it("rejects a rename that replaces the canonical node ID", () => {
    const previousPack = structuredClone(validBasicPack);
    const nextPack = structuredClone(validBasicPack);
    const previousId = nextPack.blueprint.nodes[2].id;
    nextPack.blueprint.nodes[2].id = "66666666-6666-4666-8666-666666666666";
    nextPack.blueprint.nodes[2].title = "Record Daily Habit";

    const res = validateStableIds(previousPack, nextPack, {
      operations: [{ type: "rename", nodeId: previousId }],
    });

    expect(res.valid).toBe(false);
    expect(res.errors).toContain(
      `Renamed node ${previousId} must preserve its canonical ID`,
    );
  });

  it("rejects silent edits to unrelated nodes", () => {
    const previousPack = structuredClone(validBasicPack);
    const nextPack = structuredClone(validBasicPack);
    nextPack.blueprint.nodes[1].title = "Changed Without Revision Operation";

    const res = validateStableIds(previousPack, nextPack, { operations: [] });

    expect(res.valid).toBe(false);
    expect(res.errors).toContain(
      "Node 22222222-2222-4222-8222-222222222222 changed title without a matching revision operation",
    );
  });

  it("limits rename operations to title and updatedAt changes", () => {
    const previousPack = structuredClone(validBasicPack);
    const nextPack = structuredClone(validBasicPack);
    const node = nextPack.blueprint.nodes[2];
    node.title = "Record Daily Habit";
    node.priority = "should";

    const res = validateStableIds(previousPack, nextPack, {
      operations: [{ type: "rename", nodeId: node.id }],
    });

    expect(res.errors).toContain(
      `Node ${node.id} changed priority without a matching revision operation`,
    );
  });

  it("limits move operations to parentId and updatedAt changes", () => {
    const previousPack = structuredClone(validBasicPack);
    const nextPack = structuredClone(validBasicPack);
    const node = nextPack.blueprint.nodes[2];
    node.parentId = nextPack.blueprint.nodes[0].id;
    node.title = "Moved and renamed";

    const res = validateStableIds(previousPack, nextPack, {
      operations: [{ type: "move", nodeId: node.id }],
    });

    expect(res.errors).toContain(
      `Node ${node.id} changed title without a matching revision operation`,
    );
  });

  it("limits edit operations to editable content fields", () => {
    const previousPack = structuredClone(validBasicPack);
    const nextPack = structuredClone(validBasicPack);
    const node = nextPack.blueprint.nodes[2];
    node.description = "Clarified implementation behavior";
    node.parentId = nextPack.blueprint.nodes[0].id;

    const res = validateStableIds(previousPack, nextPack, {
      operations: [{ type: "edit", nodeId: node.id }],
    });

    expect(res.errors).toContain(
      `Node ${node.id} changed parentId without a matching revision operation`,
    );
  });

  it("combines declared operations for changes on the same node", () => {
    const previousPack = structuredClone(validBasicPack);
    const nextPack = structuredClone(validBasicPack);
    const node = nextPack.blueprint.nodes[2];
    node.title = "Record Daily Habit";
    node.description = "Capture one daily check-in";
    node.parentId = nextPack.blueprint.nodes[0].id;

    const res = validateStableIds(previousPack, nextPack, {
      operations: [
        { type: "rename", nodeId: node.id },
        { type: "edit", nodeId: node.id },
        { type: "move", nodeId: node.id },
      ],
    });

    expect(res.valid).toBe(true);
  });
});
