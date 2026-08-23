import { describe, expect, it } from "vitest";
import {
  adaptiveQuestionSchema,
  applyBlueprintPatch,
  blueprintPatchOpSchema,
  ideaNormalizationOutputSchema,
  questionSelectionOutputSchema,
  readinessScoreSchema,
  unresolvedDecisionSchema,
} from "../index";

describe("Phase 2 Planning Domain & Patch Engine (P2-01)", () => {
  const rootNode = {
    id: "a0000000-0000-0000-0000-000000000001",
    title: "Habit Tracker",
    description: "Core habit tracking product",
    type: "product" as const,
    decisionState: "confirmed" as const,
    priority: "must" as const,
    deliveryPhase: "MVP",
    parentId: null,
    dependencyIds: [],
    sourceAnswerIds: ["q_init"],
    visibility: "basic" as const,
    createdAt: "2026-08-23T00:00:00.000Z",
    updatedAt: "2026-08-23T00:00:00.000Z",
  };

  const moduleNode = {
    id: "a0000000-0000-0000-0000-000000000002",
    title: "Tracking Engine",
    description: "Handles habit logging and streaks",
    type: "module" as const,
    decisionState: "assumed" as const,
    priority: "must" as const,
    deliveryPhase: "MVP",
    parentId: rootNode.id,
    dependencyIds: [],
    sourceAnswerIds: ["q_init"],
    visibility: "basic" as const,
    createdAt: "2026-08-23T00:00:00.000Z",
    updatedAt: "2026-08-23T00:00:00.000Z",
  };

  describe("Planning Schema Contracts", () => {
    it("validates adaptive question structure with recommended options", () => {
      const validQuestion = {
        id: "q_first_success",
        topic: "first_success_action",
        prompt: "Apa aksi pertama yang harus berhasil diselesaikan pengguna?",
        whyItMatters: "Menentukan alur utama dan batas MVP.",
        answerType: "single_select_with_other",
        options: [
          {
            id: "opt_log",
            label: "Mencatat kebiasaan harian",
            whyRecommended: "Inti value proposition aplikasi habit tracking",
            recommended: true,
          },
          {
            id: "opt_streak",
            label: "Melihat grafik streak",
            recommended: false,
          },
        ],
        allowSkip: true,
      };

      const parsed = adaptiveQuestionSchema.parse(validQuestion);
      expect(parsed.id).toBe("q_first_success");
      expect(parsed.options[0].recommended).toBe(true);
      expect(parsed.options[0].whyRecommended).toBeDefined();
    });

    it("validates readiness score with dimensions and critical gaps", () => {
      const readinessPayload = {
        overall: 0.75,
        readyForGeneration: true,
        dimensions: [
          { dimension: "problem_user", score: 0.9, resolved: true, notes: "Target user clear" },
          { dimension: "first_success", score: 0.8, resolved: true, notes: "Core action defined" },
          { dimension: "scope_boundary", score: 0.7, resolved: true, notes: "MVP scope bounded" },
          { dimension: "business_rules", score: 0.6, resolved: true, notes: "Streak rules defined" },
          { dimension: "technical_stack", score: 0.8, resolved: true, notes: "Web stack selected" },
          { dimension: "data_entities", score: 0.7, resolved: true, notes: "Habit and Log entities" },
        ],
        criticalGaps: [],
        unresolvedCount: 0,
      };

      const parsed = readinessScoreSchema.parse(readinessPayload);
      expect(parsed.overall).toBe(0.75);
      expect(parsed.readyForGeneration).toBe(true);
      expect(parsed.dimensions).toHaveLength(6);
    });

    it("validates unresolved decision records", () => {
      const unresolved = {
        id: "unres_001",
        topic: "push_notifications",
        prompt: "Apakah butuh push notification pengingat?",
        reason: "User skipped question during quick planning",
        nodeId: null,
        createdAt: "2026-08-23T08:00:00.000Z",
      };

      const parsed = unresolvedDecisionSchema.parse(unresolved);
      expect(parsed.id).toBe("unres_001");
      expect(parsed.nodeId).toBeNull();
    });

    it("validates idea normalization structured output contract", () => {
      const ideaOutput = {
        normalizedTitle: "HabitHero",
        summary: "A habit tracker app for developers",
        targetUser: "Remote software engineers",
        primaryProblem: "Maintaining consistent daily coding and wellness routines",
        suggestedSubtype: "saas_web",
        initialNodes: [rootNode, moduleNode],
        initialDependencies: [],
        firstQuestion: {
          id: "q_first_success",
          topic: "first_success_action",
          prompt: "Apa aksi pertama yang harus berhasil?",
          whyItMatters: "Batas MVP",
          answerType: "single_select",
          options: [{ id: "opt_1", label: "Check-in", recommended: true }],
          allowSkip: false,
        },
        readiness: {
          overall: 0.35,
          readyForGeneration: false,
          dimensions: [
            { dimension: "problem_user", score: 0.8, resolved: true, notes: "Clear" },
            { dimension: "first_success", score: 0.2, resolved: false, notes: "Pending" },
          ],
          criticalGaps: ["first_success_action"],
          unresolvedCount: 0,
        },
      };

      const parsed = ideaNormalizationOutputSchema.parse(ideaOutput);
      expect(parsed.normalizedTitle).toBe("HabitHero");
      expect(parsed.suggestedSubtype).toBe("saas_web");
    });

    it("validates question selection structured output contract", () => {
      const questionOutput = {
        readiness: {
          overall: 0.8,
          readyForGeneration: true,
          dimensions: [],
          criticalGaps: [],
          unresolvedCount: 0,
        },
        criticalGaps: [],
        contradictions: [],
        nextQuestion: null,
        blueprintPatch: [
          {
            op: "updateNode" as const,
            nodeId: rootNode.id,
            changes: { description: "Updated habit description" },
          },
        ],
        unresolvedAdditions: [],
      };

      const parsed = questionSelectionOutputSchema.parse(questionOutput);
      expect(parsed.nextQuestion).toBeNull();
      expect(parsed.blueprintPatch).toHaveLength(1);
    });

    it("validates individual blueprint patch operations via blueprintPatchOpSchema", () => {
      const addOp = { op: "addNode" as const, node: moduleNode };
      const moveOp = {
        op: "moveNode" as const,
        nodeId: moduleNode.id,
        newParentId: null,
      };
      const removeOp = { op: "removeNode" as const, nodeId: moduleNode.id };

      expect(blueprintPatchOpSchema.parse(addOp).op).toBe("addNode");
      expect(blueprintPatchOpSchema.parse(moveOp).op).toBe("moveNode");
      expect(blueprintPatchOpSchema.parse(removeOp).op).toBe("removeNode");
    });
  });

  describe("Blueprint Patch Operations & Application", () => {
    it("adds a feature node under a module", () => {
      const featureNode = {
        id: "a0000000-0000-0000-0000-000000000003",
        title: "Daily Check-in",
        description: "Mark habit completed for today",
        type: "feature" as const,
        decisionState: "confirmed" as const,
        priority: "must" as const,
        deliveryPhase: "MVP",
        parentId: moduleNode.id,
        dependencyIds: [],
        sourceAnswerIds: ["q_init", "q_first_success"],
        visibility: "basic" as const,
        createdAt: "2026-08-23T00:00:00.000Z",
        updatedAt: "2026-08-23T00:00:00.000Z",
      };

      const operations = [{ op: "addNode" as const, node: featureNode }];
      const result = applyBlueprintPatch([rootNode, moduleNode], [], operations);

      expect(result.nodes).toHaveLength(3);
      expect(result.nodes.find((n) => n.id === featureNode.id)).toBeDefined();
    });

    it("updates existing node properties and timestamps", () => {
      const operations = [
        {
          op: "updateNode" as const,
          nodeId: moduleNode.id,
          changes: {
            title: "Habit Tracking & Streak Core",
            priority: "must" as const,
            decisionState: "confirmed" as const,
          },
        },
      ];

      const result = applyBlueprintPatch([rootNode, moduleNode], [], operations);
      const updated = result.nodes.find((n) => n.id === moduleNode.id);

      expect(updated?.title).toBe("Habit Tracking & Streak Core");
      expect(updated?.decisionState).toBe("confirmed");
    });

    it("moves a node to a new valid parent", () => {
      const module2 = {
        id: "a0000000-0000-0000-0000-000000000004",
        title: "Analytics Module",
        description: "Habit charts",
        type: "module" as const,
        decisionState: "confirmed" as const,
        priority: "should" as const,
        deliveryPhase: "Phase 2",
        parentId: rootNode.id,
        dependencyIds: [],
        sourceAnswerIds: ["q_init"],
        visibility: "basic" as const,
        createdAt: "2026-08-23T00:00:00.000Z",
        updatedAt: "2026-08-23T00:00:00.000Z",
      };

      const featureNode = {
        id: "a0000000-0000-0000-0000-000000000003",
        title: "Streak Chart",
        description: "Visual streak breakdown",
        type: "feature" as const,
        decisionState: "confirmed" as const,
        priority: "should" as const,
        deliveryPhase: "Phase 2",
        parentId: moduleNode.id,
        dependencyIds: [],
        sourceAnswerIds: ["q_init"],
        visibility: "basic" as const,
        createdAt: "2026-08-23T00:00:00.000Z",
        updatedAt: "2026-08-23T00:00:00.000Z",
      };

      const operations = [
        { op: "moveNode" as const, nodeId: featureNode.id, newParentId: module2.id },
      ];

      const result = applyBlueprintPatch([rootNode, moduleNode, module2, featureNode], [], operations);
      const moved = result.nodes.find((n) => n.id === featureNode.id);
      expect(moved?.parentId).toBe(module2.id);
    });

    it("removes a node and cascades removal to its children and dependencies", () => {
      const featureNode = {
        id: "a0000000-0000-0000-0000-000000000003",
        title: "Daily Check-in",
        description: "Mark habit completed",
        type: "feature" as const,
        decisionState: "confirmed" as const,
        priority: "must" as const,
        deliveryPhase: "MVP",
        parentId: moduleNode.id,
        dependencyIds: [],
        sourceAnswerIds: ["q_init"],
        visibility: "basic" as const,
        createdAt: "2026-08-23T00:00:00.000Z",
        updatedAt: "2026-08-23T00:00:00.000Z",
      };

      const subfeatureNode = {
        id: "a0000000-0000-0000-0000-000000000005",
        title: "Haptic Feedback on Check-in",
        description: "Vibrate on success",
        type: "subfeature" as const,
        decisionState: "assumed" as const,
        priority: "could" as const,
        deliveryPhase: "MVP",
        parentId: featureNode.id,
        dependencyIds: [],
        sourceAnswerIds: ["q_init"],
        visibility: "basic" as const,
        createdAt: "2026-08-23T00:00:00.000Z",
        updatedAt: "2026-08-23T00:00:00.000Z",
      };

      const dependency = {
        fromId: featureNode.id,
        toId: moduleNode.id,
        type: "requires" as const,
      };

      const operations = [{ op: "removeNode" as const, nodeId: featureNode.id }];
      const result = applyBlueprintPatch(
        [rootNode, moduleNode, featureNode, subfeatureNode],
        [dependency],
        operations,
      );

      expect(result.nodes).toHaveLength(2);
      expect(result.nodes.find((n) => n.id === featureNode.id)).toBeUndefined();
      expect(result.nodes.find((n) => n.id === subfeatureNode.id)).toBeUndefined();
      expect(result.dependencies).toHaveLength(0);
    });

    it("adds and removes dependencies between valid nodes", () => {
      const module2 = {
        id: "a0000000-0000-0000-0000-000000000004",
        title: "Auth Module",
        description: "User accounts",
        type: "module" as const,
        decisionState: "confirmed" as const,
        priority: "must" as const,
        deliveryPhase: "MVP",
        parentId: rootNode.id,
        dependencyIds: [],
        sourceAnswerIds: ["q_init"],
        visibility: "basic" as const,
        createdAt: "2026-08-23T00:00:00.000Z",
        updatedAt: "2026-08-23T00:00:00.000Z",
      };

      const addOp = {
        op: "addDependency" as const,
        dependency: {
          fromId: moduleNode.id,
          toId: module2.id,
          type: "requires" as const,
        },
      };

      const addedResult = applyBlueprintPatch([rootNode, moduleNode, module2], [], [addOp]);
      expect(addedResult.dependencies).toHaveLength(1);
      expect(addedResult.dependencies[0].fromId).toBe(moduleNode.id);

      const removeOp = {
        op: "removeDependency" as const,
        fromId: moduleNode.id,
        toId: module2.id,
      };

      const removedResult = applyBlueprintPatch(
        [rootNode, moduleNode, module2],
        addedResult.dependencies,
        [removeOp],
      );
      expect(removedResult.dependencies).toHaveLength(0);
    });

    it("throws an error when a patch creates an invalid graph hierarchy", () => {
      // Trying to attach a feature directly to product (must attach to module)
      const invalidFeature = {
        id: "a0000000-0000-0000-0000-000000000003",
        title: "Invalid Feature",
        description: "Bad hierarchy",
        type: "feature" as const,
        decisionState: "confirmed" as const,
        priority: "must" as const,
        deliveryPhase: "MVP",
        parentId: rootNode.id, // invalid: feature parent must be module
        dependencyIds: [],
        sourceAnswerIds: ["q_init"],
        visibility: "basic" as const,
        createdAt: "2026-08-23T00:00:00.000Z",
        updatedAt: "2026-08-23T00:00:00.000Z",
      };

      const operations = [{ op: "addNode" as const, node: invalidFeature }];

      expect(() =>
        applyBlueprintPatch([rootNode, moduleNode], [], operations),
      ).toThrowError(/Invalid blueprint patch/);
    });

    it("throws an error when a patch creates a dependency cycle", () => {
      const module2 = {
        id: "a0000000-0000-0000-0000-000000000004",
        title: "Auth Module",
        description: "User accounts",
        type: "module" as const,
        decisionState: "confirmed" as const,
        priority: "must" as const,
        deliveryPhase: "MVP",
        parentId: rootNode.id,
        dependencyIds: [],
        sourceAnswerIds: ["q_init"],
        visibility: "basic" as const,
        createdAt: "2026-08-23T00:00:00.000Z",
        updatedAt: "2026-08-23T00:00:00.000Z",
      };

      const existingDeps = [
        { fromId: moduleNode.id, toId: module2.id, type: "requires" as const },
      ];

      // Adding inverse dependency causes cycle moduleNode -> module2 -> moduleNode
      const operations = [
        {
          op: "addDependency" as const,
          dependency: { fromId: module2.id, toId: moduleNode.id, type: "requires" as const },
        },
      ];

      expect(() =>
        applyBlueprintPatch([rootNode, moduleNode, module2], existingDeps, operations),
      ).toThrowError(/Dependency cycle detected/);
    });

    it("throws an error when updating or moving a non-existent node", () => {
      const operations = [
        {
          op: "updateNode" as const,
          nodeId: "a0000000-0000-0000-0000-999999999999",
          changes: { title: "Ghost Node" },
        },
      ];

      expect(() =>
        applyBlueprintPatch([rootNode, moduleNode], [], operations),
      ).toThrowError(/Node not found: a0000000-0000-0000-0000-999999999999/);
    });
  });
});
