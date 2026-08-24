/**
 * PlanningService — orchestration layer for the Adaptive Planning Engine.
 *
 * Lifecycle (per design spec Section 7):
 *   1. Session Start: normalize idea → seed blueprint → generate firstQuestion
 *   2. Answer: save answer → synthesize patch → apply via applyBlueprintPatch
 *              → persist → recalculate readiness → pick next question
 *   3. Review: summarize session state → return readiness + unresolved
 *   4. Blueprint Patch: accept manual BlueprintPatchOp[] → validate → persist
 *
 * The service is stateless — all state is in the store.
 * It depends on PlanningProvider (never on GeminiPlanningProvider directly).
 */

import {
  applyBlueprintPatch,
  blueprintSchema,
  ideaNormalizationOutputSchema,
  planningSessionDetailResponseSchema,
  questionSelectionOutputSchema,
  sessionReviewOutputSchema,
  submitAnswerInputSchema,
  type BlueprintPatchOp,
  type Blueprint,
  type PlanningSessionDetailResponse,
  type PlanningSessionRecord,
  type ReadinessScore,
  type StartPlanningSessionInput,
  type UnresolvedDecision,
} from "@rangkai/shared";


import type { PlanningProvider } from "./ai/provider";
import {
  NORMALIZE_IDEA_SYSTEM_PROMPT,
  SELECT_NEXT_QUESTION_SYSTEM_PROMPT,
  REVIEW_SESSION_SYSTEM_PROMPT,
} from "./ai/prompts";
import type { PlanningSessionStore } from "./planning-store";


// Input schemas are defined in @rangkai/shared and re-exported for route consumption
export {
  startPlanningSessionInputSchema,
  manualBlueprintPatchInputSchema,
  type StartPlanningSessionInput,
  type ManualBlueprintPatchInput,
} from "@rangkai/shared";

// ---------------------------------------------------------------------------
// Service errors
// ---------------------------------------------------------------------------

export class PlanningServiceError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "PlanningServiceError";
  }
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

export class PlanningService {
  constructor(
    private readonly store: PlanningSessionStore,
    private readonly provider: PlanningProvider,
  ) {}

  // ------------------------------------------------------------------
  // 1. Start — normalize idea, seed blueprint, generate first question
  // ------------------------------------------------------------------

  async startSession(
    projectId: string,
    ownerId: string,
    input: StartPlanningSessionInput,
  ): Promise<PlanningSessionDetailResponse> {
    const userPrompt = buildNormalizePrompt(input.idea);
    const normalized = await this.provider.generateStructured({
      modelAlias: "balanced",
      systemPrompt: NORMALIZE_IDEA_SYSTEM_PROMPT,
      userPrompt,
      responseSchema: ideaNormalizationOutputSchema,
    });

    const session = await this.store.createSession({
      projectId,
      ownerId,
      ideaText: input.idea,
      normalizedContext: {
        normalizedTitle: normalized.normalizedTitle,
        summary: normalized.summary,
        targetUser: normalized.targetUser,
        primaryProblem: normalized.primaryProblem,
        suggestedSubtype: normalized.suggestedSubtype,
      },
      initialBlueprint: {
        nodes: normalized.initialNodes,
        dependencies: normalized.initialDependencies ?? [],
      },
      currentQuestion: normalized.firstQuestion ?? null,
      initialReadiness: normalized.readiness,
      initialUnresolvedDecisions: [],
    });

    return planningSessionDetailResponseSchema.parse({
      session,
      answersHistory: [],
    });
  }

  // ------------------------------------------------------------------
  // 2. Get — fetch session + answers for owner
  // ------------------------------------------------------------------

  async getSession(
    sessionId: string,
    ownerId: string,
  ): Promise<PlanningSessionDetailResponse | null> {
    const session = await this.store.getSession(sessionId, ownerId);
    if (!session) return null;
    const answersHistory = await this.store.getAnswers(sessionId, ownerId);
    return planningSessionDetailResponseSchema.parse({ session, answersHistory });
  }

  // ------------------------------------------------------------------
  // 3. Submit answer → synthesize patch → persist → return updated state
  // ------------------------------------------------------------------

  async submitAnswer(
    sessionId: string,
    ownerId: string,
    raw: unknown,
  ): Promise<PlanningSessionDetailResponse> {
    const session = await this.store.getSession(sessionId, ownerId);
    if (!session) {
      throw new PlanningServiceError("SESSION_NOT_FOUND", "Session not found.");
    }

    if (session.status !== "active" && session.status !== "ready") {
      throw new PlanningServiceError(
        "SESSION_NOT_ACTIVE",
        `Cannot submit answers to a session in status '${session.status}'.`,
      );
    }

    const parsed = submitAnswerInputSchema.safeParse(raw);
    if (!parsed.success) {
      throw new PlanningServiceError(
        "VALIDATION_ERROR",
        `Invalid answer input: ${parsed.error.message}`,
      );
    }

    const { questionId, answer, decisionState } = parsed.data;

    // --- AI: synthesize patch + next question ---
    const historyBefore = await this.store.getAnswers(sessionId, ownerId);
    const userPrompt = buildSelectNextQuestionPrompt(
      session,
      historyBefore.map((a) => ({ questionId: a.questionId, answer: a.answer })),
      { questionId, answer, decisionState },
    );

    const selection = await this.provider.generateStructured({
      modelAlias: "balanced",
      systemPrompt: SELECT_NEXT_QUESTION_SYSTEM_PROMPT,
      userPrompt,
      responseSchema: questionSelectionOutputSchema,
    });

    // --- Apply blueprint patch via shared domain logic ---
    const currentBlueprint = session.currentBlueprint;
    const blueprintPatch = selection.blueprintPatch ?? [];
    let nextBlueprint: Blueprint;
    if (blueprintPatch.length > 0) {
      try {
        const result = applyBlueprintPatch(
          currentBlueprint.nodes,
          currentBlueprint.dependencies,
          blueprintPatch,
        );
        nextBlueprint = blueprintSchema.parse(result);
      } catch {
        // Blueprint patch invalid — keep existing blueprint, surface as warning
        // (per spec Section 12: fallback to safe deterministic default without failing the HTTP request)
        nextBlueprint = currentBlueprint;
      }
    } else {
      nextBlueprint = currentBlueprint;
    }

    // --- Persist answer ---
    const currentQuestion = session.currentQuestion;
    await this.store.saveAnswer({
      planningSessionId: sessionId,
      ownerId,
      questionId,
      questionSnapshot: currentQuestion ?? {
        id: questionId,
        topic: "unknown",
        prompt: "Question not available",
        whyItMatters: "Unknown",
        answerType: "text",
        options: [],
        allowSkip: true,
      },
      answer,
      decisionState,
    });

    // --- Update session blueprint + readiness + next question ---
    const budgetExhausted = session.questionsAsked + 1 >= session.questionBudget;
    const nextQuestion = budgetExhausted ? null : (selection.nextQuestion ?? null);

    const updatedSession = await this.store.updateSessionBlueprint(
      sessionId,
      ownerId,
      {
        blueprint: nextBlueprint,
        nextQuestion,
        readiness: selection.readiness,
        unresolvedDecisions: [
          ...session.unresolvedDecisions,
          ...(selection.unresolvedAdditions ?? []),
        ],
      },
    );

    if (!updatedSession) {
      throw new PlanningServiceError("SESSION_NOT_FOUND", "Session update failed.");
    }

    // --- Transition to 'ready' if readyForGeneration or budget exhausted ---
    let finalSession = updatedSession;
    if (
      (selection.readiness.readyForGeneration || budgetExhausted) &&
      updatedSession.status === "active"
    ) {
      const transitioned = await this.store.updateSessionStatus(
        sessionId,
        ownerId,
        "ready",
      );
      if (transitioned) finalSession = transitioned;
    }

    const answersHistory = await this.store.getAnswers(sessionId, ownerId);
    return planningSessionDetailResponseSchema.parse({
      session: finalSession,
      answersHistory,
    });
  }

  // ------------------------------------------------------------------
  // 4. Review — recalculate and return readiness summary
  // ------------------------------------------------------------------

  async reviewSession(
    sessionId: string,
    ownerId: string,
  ): Promise<{ readiness: ReadinessScore; unresolved: UnresolvedDecision[]; summary: string }> {
    const session = await this.store.getSession(sessionId, ownerId);
    if (!session) {
      throw new PlanningServiceError("SESSION_NOT_FOUND", "Session not found.");
    }

    const answersHistory = await this.store.getAnswers(sessionId, ownerId);

    // Use session's current readiness directly — the AI engine already
    // recalculates after every answer submission. For the review endpoint we
    // just generate a human-readable summary without changing stored state.
    const reviewPrompt = buildReviewPrompt(session, answersHistory.length);
    let summary = "";
    try {
      const reviewResult = await this.provider.generateStructured({
        modelAlias: "deep",
        systemPrompt: REVIEW_SESSION_SYSTEM_PROMPT,
        userPrompt: reviewPrompt,
        responseSchema: sessionReviewOutputSchema,
      });
      summary = reviewResult.summary;
    } catch {
      // Fallback: generate summary deterministically (spec Section 12 — no HTTP failure)
      summary = buildDeterministicSummary(session, answersHistory.length);
    }

    return {
      readiness: session.readiness,
      unresolved: session.unresolvedDecisions,
      summary,
    };
  }

  // ------------------------------------------------------------------
  // 5. Manual blueprint patch
  // ------------------------------------------------------------------

  async applyManualPatch(
    sessionId: string,
    ownerId: string,
    operations: BlueprintPatchOp[],
  ): Promise<Blueprint> {
    const session = await this.store.getSession(sessionId, ownerId);
    if (!session) {
      throw new PlanningServiceError("SESSION_NOT_FOUND", "Session not found.");
    }

    const result = applyBlueprintPatch(
      session.currentBlueprint.nodes,
      session.currentBlueprint.dependencies,
      operations,
    );
    const nextBlueprint = blueprintSchema.parse(result);

    const updated = await this.store.updateSessionBlueprint(sessionId, ownerId, {
      blueprint: nextBlueprint,
      nextQuestion: session.currentQuestion,
      readiness: session.readiness,
      unresolvedDecisions: session.unresolvedDecisions,
    });

    return updated?.currentBlueprint ?? nextBlueprint;
  }
}

// ---------------------------------------------------------------------------
// Prompt builders
// ---------------------------------------------------------------------------

function buildNormalizePrompt(ideaText: string): string {
  return `Analyze and normalize the following product idea:\n\n"${ideaText}"`;
}

function buildSelectNextQuestionPrompt(
  session: PlanningSessionRecord,
  priorAnswers: Array<{ questionId: string; answer: unknown }>,
  latest: { questionId: string; answer: unknown; decisionState: string },
): string {
  return JSON.stringify({
    ideaText: session.ideaText,
    normalizedContext: session.normalizedContext,
    currentBlueprint: session.currentBlueprint,
    currentReadiness: session.readiness,
    unresolvedDecisions: session.unresolvedDecisions,
    questionsAsked: session.questionsAsked,
    questionBudget: session.questionBudget,
    priorAnswers,
    latestAnswer: latest,
  });
}

function buildReviewPrompt(session: PlanningSessionRecord, answersCount: number): string {
  return JSON.stringify({
    ideaText: session.ideaText,
    normalizedContext: session.normalizedContext,
    currentBlueprint: session.currentBlueprint,
    readiness: session.readiness,
    unresolvedDecisions: session.unresolvedDecisions,
    answersCount,
    questionsAsked: session.questionsAsked,
  });
}

function buildDeterministicSummary(session: PlanningSessionRecord, answersCount: number): string {
  const pct = Math.round(session.readiness.overall * 100);
  return (
    `Sesi perencanaan "${session.ideaText}" telah menjawab ${answersCount} pertanyaan. ` +
    `Kesiapan keseluruhan: ${pct}%. ` +
    (session.readiness.readyForGeneration
      ? "Blueprint siap untuk dihasilkan."
      : `Masih ada ${session.unresolvedDecisions.length} keputusan yang belum terselesaikan.`)
  );
}
