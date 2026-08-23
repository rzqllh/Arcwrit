import { describe, expect, it } from "vitest";

import {
  type CreatePlanningSessionInput,
  type SaveAnswerInput,
  MemoryPlanningSessionStore,
} from "./planning-store";

describe("MemoryPlanningSessionStore", () => {
  const userId = "00000000-0000-0000-0000-000000000001";
  const otherUserId = "00000000-0000-0000-0000-999999999999";
  const projectId = "00000000-0000-0000-0000-000000000010";

  const baseSessionInput: CreatePlanningSessionInput = {
    projectId,
    ownerId: userId,
    ideaText: "AI code reviewer for GitHub",
    normalizedContext: { title: "CodeReviewer AI" },
    initialBlueprint: { nodes: [], dependencies: [] },
    currentQuestion: {
      id: "q_init",
      topic: "target_user",
      prompt: "Who is the primary user?",
      whyItMatters: "Sets the context for all decisions",
      answerType: "text",
      options: [],
      allowSkip: false,
    },
  };

  describe("createSession", () => {
    it("creates a session with correct defaults and returns a valid record", async () => {
      const store = new MemoryPlanningSessionStore();
      const session = await store.createSession(baseSessionInput);

      expect(session.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      );
      expect(session.ideaText).toBe("AI code reviewer for GitHub");
      expect(session.ownerId).toBe(userId);
      expect(session.projectId).toBe(projectId);
      expect(session.status).toBe("active");
      expect(session.questionsAsked).toBe(0);
      expect(session.questionBudget).toBe(15);
      expect(session.fundingSource).toBe("hosted");
      expect(session.readiness.overall).toBe(0);
      expect(session.readiness.readyForGeneration).toBe(false);
      expect(session.unresolvedDecisions).toEqual([]);
      expect(session.currentQuestion?.id).toBe("q_init");
      expect(session.completedAt).toBeNull();
    });

    it("creates a session with no initial question when null is passed", async () => {
      const store = new MemoryPlanningSessionStore();
      const session = await store.createSession({
        ...baseSessionInput,
        currentQuestion: null,
      });

      expect(session.currentQuestion).toBeNull();
    });
  });

  describe("getSession — owner isolation", () => {
    it("returns session for the owning user", async () => {
      const store = new MemoryPlanningSessionStore();
      const created = await store.createSession(baseSessionInput);

      const fetched = await store.getSession(created.id, userId);
      expect(fetched).not.toBeNull();
      expect(fetched!.id).toBe(created.id);
      expect(fetched!.ownerId).toBe(userId);
    });

    it("returns null when a different user requests the session", async () => {
      const store = new MemoryPlanningSessionStore();
      const created = await store.createSession(baseSessionInput);

      const fetched = await store.getSession(created.id, otherUserId);
      expect(fetched).toBeNull();
    });

    it("returns null for a non-existent session id", async () => {
      const store = new MemoryPlanningSessionStore();
      const fetched = await store.getSession(
        "00000000-dead-4000-8000-000000000000",
        userId,
      );
      expect(fetched).toBeNull();
    });
  });

  describe("getActiveSessionForProject — owner isolation", () => {
    it("returns the active session for a given project and owner", async () => {
      const store = new MemoryPlanningSessionStore();
      const created = await store.createSession(baseSessionInput);

      const active = await store.getActiveSessionForProject(projectId, userId);
      expect(active).not.toBeNull();
      expect(active!.id).toBe(created.id);
    });

    it("returns null when no active session exists for that project+owner pair", async () => {
      const store = new MemoryPlanningSessionStore();
      const active = await store.getActiveSessionForProject(
        "00000000-0000-4000-8000-000000000099",
        userId,
      );
      expect(active).toBeNull();
    });

    it("does not expose a session to a different owner", async () => {
      const store = new MemoryPlanningSessionStore();
      await store.createSession(baseSessionInput);

      const active = await store.getActiveSessionForProject(projectId, otherUserId);
      expect(active).toBeNull();
    });
  });

  describe("saveAnswer", () => {
    it("saves an answer and returns it with a generated id", async () => {
      const store = new MemoryPlanningSessionStore();
      const session = await store.createSession(baseSessionInput);

      const answerInput: SaveAnswerInput = {
        planningSessionId: session.id,
        ownerId: userId,
        questionId: "q_target",
        questionSnapshot: {
          id: "q_target",
          topic: "target_user",
          prompt: "Who are you building for?",
          whyItMatters: "Defines scope",
          answerType: "text",
          options: [],
          allowSkip: true,
        },
        answer: { customText: "Cafe owners in Jakarta" },
        decisionState: "confirmed",
      };

      const saved = await store.saveAnswer(answerInput);

      expect(saved.id).toBeDefined();
      expect(saved.questionId).toBe("q_target");
      expect(saved.decisionState).toBe("confirmed");
      expect(saved.planningSessionId).toBe(session.id);
    });

    it("rejects saving an answer for a session owned by a different user", async () => {
      const store = new MemoryPlanningSessionStore();
      const session = await store.createSession(baseSessionInput);

      await expect(
        store.saveAnswer({
          planningSessionId: session.id,
          ownerId: otherUserId, // wrong owner
          questionId: "q_target",
          questionSnapshot: {
            id: "q_target",
            topic: "target_user",
            prompt: "Who?",
            whyItMatters: "Context",
            answerType: "text",
            options: [],
            allowSkip: true,
          },
          answer: { customText: "unauthorized" },
          decisionState: "confirmed",
        }),
      ).rejects.toThrow("Session not found or access denied");
    });
  });

  describe("getAnswers", () => {
    it("returns all answers for a session in insertion order", async () => {
      const store = new MemoryPlanningSessionStore();
      const session = await store.createSession(baseSessionInput);

      const snapshot = {
        id: "q_x",
        topic: "x",
        prompt: "?",
        whyItMatters: "context",
        answerType: "text" as const,
        options: [],
        allowSkip: true,
      };

      await store.saveAnswer({
        planningSessionId: session.id,
        ownerId: userId,
        questionId: "q_first",
        questionSnapshot: snapshot,
        answer: { customText: "First answer" },
        decisionState: "confirmed",
      });
      await store.saveAnswer({
        planningSessionId: session.id,
        ownerId: userId,
        questionId: "q_second",
        questionSnapshot: snapshot,
        answer: { selectedOptionIds: ["opt_a"] },
        decisionState: "assumed",
      });

      const answers = await store.getAnswers(session.id, userId);
      expect(answers).toHaveLength(2);
      expect(answers[0].questionId).toBe("q_first");
      expect(answers[1].questionId).toBe("q_second");
      expect(answers[1].decisionState).toBe("assumed");
    });

    it("returns empty array for a session with no answers", async () => {
      const store = new MemoryPlanningSessionStore();
      const session = await store.createSession(baseSessionInput);
      const answers = await store.getAnswers(session.id, userId);
      expect(answers).toHaveLength(0);
    });

    it("returns empty array when session belongs to a different owner", async () => {
      const store = new MemoryPlanningSessionStore();
      const session = await store.createSession(baseSessionInput);
      const answers = await store.getAnswers(session.id, otherUserId);
      expect(answers).toHaveLength(0);
    });
  });

  describe("updateSessionBlueprint", () => {
    it("updates the blueprint and increments questionsAsked", async () => {
      const store = new MemoryPlanningSessionStore();
      const session = await store.createSession(baseSessionInput);

      const newBlueprint = {
        nodes: [
          {
            id: "a0000000-0000-4000-8000-000000000001",
            title: "Product",
            type: "product" as const,
            decisionState: "confirmed" as const,
            priority: "must" as const,
            deliveryPhase: "MVP",
            parentId: null,
            dependencyIds: [],
            sourceAnswerIds: ["q_init"],
            visibility: "basic" as const,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ],
        dependencies: [],
      };

      const newQuestion = {
        id: "q_next",
        topic: "scope",
        prompt: "What is the scope?",
        whyItMatters: "MVP boundaries",
        answerType: "text" as const,
        options: [],
        allowSkip: true,
      };

      const updated = await store.updateSessionBlueprint(session.id, userId, {
        blueprint: newBlueprint,
        nextQuestion: newQuestion,
        readiness: {
          overall: 0.3,
          readyForGeneration: false,
          dimensions: [],
          criticalGaps: ["scope_boundary"],
          unresolvedCount: 1,
        },
        unresolvedDecisions: [],
      });

      expect(updated).not.toBeNull();
      expect(updated!.currentBlueprint.nodes).toHaveLength(1);
      expect(updated!.questionsAsked).toBe(1);
      expect(updated!.currentQuestion?.id).toBe("q_next");
      expect(updated!.readiness.overall).toBe(0.3);
    });

    it("returns null when owner does not match", async () => {
      const store = new MemoryPlanningSessionStore();
      const session = await store.createSession(baseSessionInput);

      const updated = await store.updateSessionBlueprint(
        session.id,
        otherUserId,
        {
          blueprint: { nodes: [], dependencies: [] },
          nextQuestion: null,
          readiness: {
            overall: 0,
            readyForGeneration: false,
            dimensions: [],
            criticalGaps: [],
            unresolvedCount: 0,
          },
          unresolvedDecisions: [],
        },
      );

      expect(updated).toBeNull();
    });
  });

  describe("updateSessionStatus", () => {
    it("transitions status following valid state machine rules", async () => {
      const store = new MemoryPlanningSessionStore();
      const session = await store.createSession(baseSessionInput);
      expect(session.status).toBe("active");

      const updated = await store.updateSessionStatus(
        session.id,
        userId,
        "ready",
      );
      expect(updated?.status).toBe("ready");
    });

    it("throws when the transition is invalid", async () => {
      const store = new MemoryPlanningSessionStore();
      const session = await store.createSession(baseSessionInput);

      await expect(
        store.updateSessionStatus(session.id, userId, "completed"),
      ).rejects.toThrow("Invalid planning session transition");
    });

    it("returns null when owner does not match", async () => {
      const store = new MemoryPlanningSessionStore();
      const session = await store.createSession(baseSessionInput);
      const updated = await store.updateSessionStatus(
        session.id,
        otherUserId,
        "ready",
      );
      expect(updated).toBeNull();
    });
  });
});
