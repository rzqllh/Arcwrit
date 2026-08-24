import type { SupabaseClient } from "@supabase/supabase-js";
import {
  answerRecordSchema,
  planningSessionRecordSchema,
  validatePlanningSessionTransition,
  type AdaptiveQuestion,
  type AnswerInput,
  type AnswerRecord,
  type Blueprint,
  type DecisionState,
  type PlanningSessionRecord,
  type PlanningSessionStatus,
  type ReadinessScore,
  type UnresolvedDecision,
} from "@rangkai/shared";


// ---------------------------------------------------------------------------
// Input types
// ---------------------------------------------------------------------------

export interface CreatePlanningSessionInput {
  projectId: string;
  ownerId: string;
  ideaText: string;
  /** Validated output from the idea normalization step */
  normalizedContext: Record<string, unknown>;
  initialBlueprint: Blueprint;
  currentQuestion: AdaptiveQuestion | null;
  initialReadiness?: ReadinessScore;
  initialUnresolvedDecisions?: UnresolvedDecision[];
  fundingSource?: "hosted" | "byok";
  questionBudget?: number;
}

export interface SaveAnswerInput {
  planningSessionId: string;
  ownerId: string;
  questionId: string;
  questionSnapshot: AdaptiveQuestion;
  answer: AnswerInput;
  decisionState: DecisionState;
}

export interface UpdateBlueprintInput {
  blueprint: Blueprint;
  nextQuestion: AdaptiveQuestion | null;
  readiness: ReadinessScore;
  unresolvedDecisions: UnresolvedDecision[];
}

// ---------------------------------------------------------------------------
// Store interface
// ---------------------------------------------------------------------------

export interface PlanningSessionStore {
  createSession(
    input: CreatePlanningSessionInput,
  ): Promise<PlanningSessionRecord>;

  getSession(
    sessionId: string,
    ownerId: string,
  ): Promise<PlanningSessionRecord | null>;

  getActiveSessionForProject(
    projectId: string,
    ownerId: string,
  ): Promise<PlanningSessionRecord | null>;

  saveAnswer(input: SaveAnswerInput): Promise<AnswerRecord>;

  getAnswers(sessionId: string, ownerId: string): Promise<AnswerRecord[]>;

  updateSessionBlueprint(
    sessionId: string,
    ownerId: string,
    input: UpdateBlueprintInput,
  ): Promise<PlanningSessionRecord | null>;

  updateSessionStatus(
    sessionId: string,
    ownerId: string,
    nextStatus: PlanningSessionStatus,
  ): Promise<PlanningSessionRecord | null>;
}

// ---------------------------------------------------------------------------
// Error
// ---------------------------------------------------------------------------

export class PlanningSessionStoreError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "PlanningSessionStoreError";
  }
}

const DEFAULT_INITIAL_READINESS: ReadinessScore = {
  overall: 0,
  readyForGeneration: false,
  dimensions: [],
  criticalGaps: [],
  unresolvedCount: 0,
};

// ---------------------------------------------------------------------------
// MemoryPlanningSessionStore — used in unit tests and local dev
// ---------------------------------------------------------------------------

export class MemoryPlanningSessionStore implements PlanningSessionStore {
  private readonly sessions = new Map<string, PlanningSessionRecord>();
  private readonly answers = new Map<string, AnswerRecord[]>();

  async createSession(
    input: CreatePlanningSessionInput,
  ): Promise<PlanningSessionRecord> {
    const now = new Date().toISOString();
    const session = planningSessionRecordSchema.parse({
      id: crypto.randomUUID(),
      projectId: input.projectId,
      ownerId: input.ownerId,
      status: "active",
      ideaText: input.ideaText,
      normalizedContext: input.normalizedContext,
      currentBlueprint: input.initialBlueprint,
      readiness: input.initialReadiness ?? DEFAULT_INITIAL_READINESS,
      unresolvedDecisions: input.initialUnresolvedDecisions ?? [],
      currentQuestion: input.currentQuestion,
      questionBudget: input.questionBudget ?? 15,
      questionsAsked: 0,
      fundingSource: input.fundingSource ?? "hosted",
      createdAt: now,
      updatedAt: now,
      completedAt: null,
    });

    this.sessions.set(session.id, session);
    this.answers.set(session.id, []);
    return session;
  }

  async getSession(
    sessionId: string,
    ownerId: string,
  ): Promise<PlanningSessionRecord | null> {
    const session = this.sessions.get(sessionId);
    if (!session || session.ownerId !== ownerId) return null;
    return session;
  }

  async getActiveSessionForProject(
    projectId: string,
    ownerId: string,
  ): Promise<PlanningSessionRecord | null> {
    const ACTIVE_STATUSES: PlanningSessionStatus[] = [
      "active",
      "ready",
      "finalizing",
    ];
    for (const session of this.sessions.values()) {
      if (
        session.projectId === projectId &&
        session.ownerId === ownerId &&
        ACTIVE_STATUSES.includes(session.status)
      ) {
        return session;
      }
    }
    return null;
  }

  async saveAnswer(input: SaveAnswerInput): Promise<AnswerRecord> {
    const session = this.sessions.get(input.planningSessionId);
    if (!session || session.ownerId !== input.ownerId) {
      throw new PlanningSessionStoreError(
        "SESSION_NOT_FOUND",
        "Session not found or access denied",
      );
    }

    const now = new Date().toISOString();
    const record = answerRecordSchema.parse({
      id: crypto.randomUUID(),
      planningSessionId: input.planningSessionId,
      ownerId: input.ownerId,
      questionId: input.questionId,
      questionSnapshot: input.questionSnapshot,
      answer: input.answer,
      decisionState: input.decisionState,
      createdAt: now,
      updatedAt: now,
    });

    const list = this.answers.get(input.planningSessionId) ?? [];
    list.push(record);
    this.answers.set(input.planningSessionId, list);
    return record;
  }

  async getAnswers(
    sessionId: string,
    ownerId: string,
  ): Promise<AnswerRecord[]> {
    const session = this.sessions.get(sessionId);
    if (!session || session.ownerId !== ownerId) return [];
    return [...(this.answers.get(sessionId) ?? [])];
  }

  async updateSessionBlueprint(
    sessionId: string,
    ownerId: string,
    input: UpdateBlueprintInput,
  ): Promise<PlanningSessionRecord | null> {
    const session = this.sessions.get(sessionId);
    if (!session || session.ownerId !== ownerId) return null;

    const updated = planningSessionRecordSchema.parse({
      ...session,
      currentBlueprint: input.blueprint,
      currentQuestion: input.nextQuestion,
      readiness: input.readiness,
      unresolvedDecisions: input.unresolvedDecisions,
      questionsAsked: session.questionsAsked + 1,
      updatedAt: new Date().toISOString(),
    });

    this.sessions.set(sessionId, updated);
    return updated;
  }

  async updateSessionStatus(
    sessionId: string,
    ownerId: string,
    nextStatus: PlanningSessionStatus,
  ): Promise<PlanningSessionRecord | null> {
    const session = this.sessions.get(sessionId);
    if (!session || session.ownerId !== ownerId) return null;

    if (!validatePlanningSessionTransition(session.status, nextStatus)) {
      throw new PlanningSessionStoreError(
        "INVALID_TRANSITION",
        `Invalid planning session transition: ${session.status} → ${nextStatus}`,
      );
    }

    const now = new Date().toISOString();
    const updated = planningSessionRecordSchema.parse({
      ...session,
      status: nextStatus,
      completedAt:
        nextStatus === "completed" || nextStatus === "abandoned"
          ? now
          : session.completedAt,
      updatedAt: now,
    });

    this.sessions.set(sessionId, updated);
    return updated;
  }
}

// ---------------------------------------------------------------------------
// SupabasePlanningSessionStore — production implementation
// ---------------------------------------------------------------------------

const SESSION_COLUMNS = [
  "id",
  "project_id",
  "owner_id",
  "status",
  "idea_text",
  "normalized_context",
  "current_blueprint",
  "readiness",
  "unresolved_decisions",
  "current_question",
  "question_budget",
  "questions_asked",
  "funding_source",
  "created_at",
  "updated_at",
  "completed_at",
].join(",");

interface PlanningSessionRow {
  id: string;
  project_id: string;
  owner_id: string;
  status: string;
  idea_text: string;
  normalized_context: Record<string, unknown>;
  current_blueprint: Record<string, unknown>;
  readiness: Record<string, unknown>;
  unresolved_decisions: unknown[];
  current_question: Record<string, unknown> | null;
  question_budget: number;
  questions_asked: number;
  funding_source: string;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

function mapSessionRow(row: PlanningSessionRow): PlanningSessionRecord {
  return planningSessionRecordSchema.parse({
    id: row.id,
    projectId: row.project_id,
    ownerId: row.owner_id,
    status: row.status,
    ideaText: row.idea_text,
    normalizedContext: row.normalized_context || {},
    currentBlueprint: row.current_blueprint || { nodes: [], dependencies: [] },
    readiness: row.readiness || DEFAULT_INITIAL_READINESS,
    unresolvedDecisions: Array.isArray(row.unresolved_decisions)
      ? row.unresolved_decisions
      : [],
    currentQuestion: row.current_question || null,
    questionBudget: row.question_budget ?? 15,
    questionsAsked: row.questions_asked ?? 0,
    fundingSource: row.funding_source || "hosted",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    completedAt: row.completed_at || null,
  });
}

const ANSWER_COLUMNS = [
  "id",
  "planning_session_id",
  "owner_id",
  "question_id",
  "question_snapshot",
  "answer",
  "decision_state",
  "created_at",
  "updated_at",
].join(",");

interface AnswerRow {
  id: string;
  planning_session_id: string;
  owner_id: string;
  question_id: string;
  question_snapshot: Record<string, unknown>;
  answer: Record<string, unknown>;
  decision_state: string;
  created_at: string;
  updated_at: string;
}

function mapAnswerRow(row: AnswerRow): AnswerRecord {
  return answerRecordSchema.parse({
    id: row.id,
    planningSessionId: row.planning_session_id,
    ownerId: row.owner_id,
    questionId: row.question_id,
    questionSnapshot: row.question_snapshot,
    answer: row.answer,
    decisionState: row.decision_state,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
}

function throwStoreError(error: { code?: string; message: string }): never {
  throw new PlanningSessionStoreError(
    error.code ?? "PLANNING_STORE_ERROR",
    error.message,
  );
}

export class SupabasePlanningSessionStore implements PlanningSessionStore {
  constructor(private readonly client: SupabaseClient) {}

  async createSession(
    input: CreatePlanningSessionInput,
  ): Promise<PlanningSessionRecord> {
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const readiness = input.initialReadiness ?? DEFAULT_INITIAL_READINESS;
    const unresolvedDecisions = input.initialUnresolvedDecisions ?? [];

    const { data, error } = await this.client
      .from("planning_sessions")
      .insert({
        id,
        project_id: input.projectId,
        owner_id: input.ownerId,
        status: "active",
        idea_text: input.ideaText,
        normalized_context: input.normalizedContext,
        current_blueprint: input.initialBlueprint,
        current_question: input.currentQuestion,
        readiness,
        unresolved_decisions: unresolvedDecisions,
        question_budget: input.questionBudget ?? 15,
        questions_asked: 0,
        funding_source: input.fundingSource ?? "hosted",
        created_at: now,
        updated_at: now,
      })
      .select(SESSION_COLUMNS)
      .single();

    if (error) throwStoreError(error);
    return mapSessionRow(data as unknown as PlanningSessionRow);
  }

  async getSession(
    sessionId: string,
    ownerId: string,
  ): Promise<PlanningSessionRecord | null> {
    const { data, error } = await this.client
      .from("planning_sessions")
      .select(SESSION_COLUMNS)
      .eq("id", sessionId)
      .eq("owner_id", ownerId)
      .maybeSingle();

    if (error) throwStoreError(error);
    return data ? mapSessionRow(data as unknown as PlanningSessionRow) : null;
  }

  async getActiveSessionForProject(
    projectId: string,
    ownerId: string,
  ): Promise<PlanningSessionRecord | null> {
    const { data, error } = await this.client
      .from("planning_sessions")
      .select(SESSION_COLUMNS)
      .eq("project_id", projectId)
      .eq("owner_id", ownerId)
      .in("status", ["active", "ready", "finalizing"])
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throwStoreError(error);
    return data ? mapSessionRow(data as unknown as PlanningSessionRow) : null;
  }

  async saveAnswer(input: SaveAnswerInput): Promise<AnswerRecord> {
    // Verify the caller owns the session before inserting.
    // RLS also enforces this at the DB level; this is a defense-in-depth guard.
    const session = await this.getSession(input.planningSessionId, input.ownerId);
    if (!session) {
      throw new PlanningSessionStoreError(
        "SESSION_NOT_FOUND",
        "Session not found or access denied",
      );
    }

    const now = new Date().toISOString();
    const id = crypto.randomUUID();

    const { data, error } = await this.client
      .from("answers")
      .insert({
        id,
        planning_session_id: input.planningSessionId,
        owner_id: input.ownerId,
        question_id: input.questionId,
        question_snapshot: input.questionSnapshot,
        answer: input.answer,
        decision_state: input.decisionState,
        created_at: now,
        updated_at: now,
      })
      .select(ANSWER_COLUMNS)
      .single();

    if (error) throwStoreError(error);
    return mapAnswerRow(data as unknown as AnswerRow);
  }

  async getAnswers(
    sessionId: string,
    ownerId: string,
  ): Promise<AnswerRecord[]> {
    // RLS restricts to owner; explicit eq("owner_id") is a defense-in-depth check.
    const { data, error } = await this.client
      .from("answers")
      .select(ANSWER_COLUMNS)
      .eq("planning_session_id", sessionId)
      .eq("owner_id", ownerId)
      .order("created_at", { ascending: true });

    if (error) throwStoreError(error);
    return (data as unknown as AnswerRow[]).map(mapAnswerRow);
  }

  async updateSessionBlueprint(
    sessionId: string,
    ownerId: string,
    input: UpdateBlueprintInput,
  ): Promise<PlanningSessionRecord | null> {
    // Fetch current questionsAsked first (Supabase JS does not support
    // atomic read-modify-write via the REST client without an RPC call;
    // we accept the optimistic read here and rely on session-level serialization).
    const { data: fetched, error: fetchError } = await this.client
      .from("planning_sessions")
      .select("questions_asked")
      .eq("id", sessionId)
      .eq("owner_id", ownerId)
      .maybeSingle();

    if (fetchError) throwStoreError(fetchError);
    if (!fetched) return null;

    const questionsAsked =
      (fetched as unknown as { questions_asked: number }).questions_asked + 1;

    const { data: updated, error: updateError } = await this.client
      .from("planning_sessions")
      .update({
        current_blueprint: input.blueprint,
        current_question: input.nextQuestion,
        readiness: input.readiness,
        unresolved_decisions: input.unresolvedDecisions,
        questions_asked: questionsAsked,
      })
      .eq("id", sessionId)
      .eq("owner_id", ownerId)
      .select(SESSION_COLUMNS)
      .maybeSingle();

    if (updateError) throwStoreError(updateError);
    return updated
      ? mapSessionRow(updated as unknown as PlanningSessionRow)
      : null;
  }

  async updateSessionStatus(
    sessionId: string,
    ownerId: string,
    nextStatus: PlanningSessionStatus,
  ): Promise<PlanningSessionRecord | null> {
    const session = await this.getSession(sessionId, ownerId);
    if (!session) return null;

    if (!validatePlanningSessionTransition(session.status, nextStatus)) {
      throw new PlanningSessionStoreError(
        "INVALID_TRANSITION",
        `Invalid planning session transition: ${session.status} → ${nextStatus}`,
      );
    }

    const now = new Date().toISOString();
    const isTerminal = nextStatus === "completed" || nextStatus === "abandoned";

    const { data, error } = await this.client
      .from("planning_sessions")
      .update({
        status: nextStatus,
        ...(isTerminal ? { completed_at: now } : {}),
      })
      .eq("id", sessionId)
      .eq("owner_id", ownerId)
      .select(SESSION_COLUMNS)
      .maybeSingle();

    if (error) throwStoreError(error);
    return data ? mapSessionRow(data as unknown as PlanningSessionRow) : null;
  }
}
