import { z } from "zod";
import {
  blueprintDependencySchema,
  blueprintNodeSchema,
  blueprintSchema,
  rawBlueprintNodeSchema,
} from "./buildPack";
import { projectSubtypeSchema } from "./project";

export const decisionStateSchema = z.enum([
  "confirmed",
  "assumed",
  "unresolved",
]);
export type DecisionState = z.infer<typeof decisionStateSchema>;

export const questionAnswerTypeSchema = z.enum([
  "single_select",
  "single_select_with_other",
  "multi_select",
  "text",
]);
export type QuestionAnswerType = z.infer<typeof questionAnswerTypeSchema>;

export const questionOptionSchema = z
  .object({
    id: z.string().min(1),
    label: z.string().min(1),
    whyRecommended: z.string().optional(),
    recommended: z.boolean().default(false),
  })
  .strict();
export type QuestionOption = z.infer<typeof questionOptionSchema>;

const rawAdaptiveQuestionSchema = z
  .object({
    id: z.string().min(1),
    topic: z.string().min(1),
    prompt: z.string().min(1),
    whyItMatters: z.string().min(1),
    answerType: questionAnswerTypeSchema,
    options: z.array(questionOptionSchema).default([]),
    allowSkip: z.boolean().default(true),
  })
  .strict();

export const adaptiveQuestionSchema = z.preprocess((val: unknown) => {
  if (!val || typeof val !== "object") return val;
  const copy = { ...(val as Record<string, unknown>) };

  if (!copy.id || typeof copy.id !== "string") copy.id = crypto.randomUUID();

  // answerType coercion
  if (copy.answerType === "single_choice" || copy.answerType === "select" || copy.answerType === "choice") {
    copy.answerType = "single_select";
  } else if (
    copy.answerType === "multiple_choice" ||
    copy.answerType === "multiple_select" ||
    copy.answerType === "multi"
  ) {
    copy.answerType = "multi_select";
  } else if (!copy.answerType || !["single_select", "single_select_with_other", "multi_select", "text"].includes(copy.answerType as string)) {
    copy.answerType = "single_select";
  }

  if (!copy.topic || typeof copy.topic !== "string") copy.topic = "scope_boundary";
  if (!copy.prompt || typeof copy.prompt !== "string") copy.prompt = "Tentukan prioritas cakupan modul pertama.";
  if (!copy.whyItMatters || typeof copy.whyItMatters !== "string") {
    copy.whyItMatters = "Membantu mengonfirmasi batasan arsitektur sistem.";
  }
  if (!Array.isArray(copy.options)) copy.options = [];
  if (typeof copy.allowSkip !== "boolean") copy.allowSkip = true;

  return copy;
}, rawAdaptiveQuestionSchema);
export type AdaptiveQuestion = z.infer<typeof adaptiveQuestionSchema>;

const rawReadinessDimensionSchema = z
  .object({
    dimension: z.string().min(1),
    score: z.number().min(0).max(1),
    resolved: z.boolean(),
    notes: z.string(),
  })
  .strict();

export const readinessDimensionSchema = z.preprocess((val: unknown) => {
  if (!val || typeof val !== "object") return val;
  const copy = { ...(val as Record<string, unknown>) };

  if (!copy.dimension && copy.name) copy.dimension = copy.name;
  if (!copy.dimension || typeof copy.dimension !== "string") copy.dimension = "scope_boundary";
  if (typeof copy.score !== "number") copy.score = 0.2;
  if (typeof copy.resolved !== "boolean") copy.resolved = false;
  if (typeof copy.notes !== "string") copy.notes = "";
  delete copy.name;

  return copy;
}, rawReadinessDimensionSchema);
export type ReadinessDimension = z.infer<typeof readinessDimensionSchema>;

const rawReadinessScoreSchema = z
  .object({
    overall: z.number().min(0).max(1),
    readyForGeneration: z.boolean(),
    dimensions: z.array(readinessDimensionSchema),
    criticalGaps: z.array(z.string()),
    unresolvedCount: z.number().int().min(0),
  })
  .strict();

export const readinessScoreSchema = z.preprocess((val: unknown) => {
  if (!val || typeof val !== "object") return val;
  const copy = { ...(val as Record<string, unknown>) };

  if (typeof copy.overall !== "number") copy.overall = 0.15;
  if (typeof copy.readyForGeneration !== "boolean") copy.readyForGeneration = false;
  if (!Array.isArray(copy.dimensions)) copy.dimensions = [];
  if (!Array.isArray(copy.criticalGaps)) copy.criticalGaps = [];
  if (typeof copy.unresolvedCount !== "number") {
    copy.unresolvedCount = (copy.dimensions as any[]).filter((d: any) => !d?.resolved).length;
  }

  return copy;
}, rawReadinessScoreSchema);
export type ReadinessScore = z.infer<typeof readinessScoreSchema>;

export const unresolvedDecisionSchema = z
  .object({
    id: z.string().min(1),
    topic: z.string().min(1),
    prompt: z.string().min(1),
    reason: z.string().min(1),
    nodeId: z.string().uuid().nullable().optional(),
    createdAt: z.string().datetime({ offset: true }),
  })
  .strict();
export type UnresolvedDecision = z.infer<typeof unresolvedDecisionSchema>;

export const rawBlueprintPatchOpSchema = z.discriminatedUnion("op", [
  z
    .object({
      op: z.literal("addNode"),
      node: blueprintNodeSchema,
    })
    .strict(),
  z
    .object({
      op: z.literal("updateNode"),
      nodeId: z.string().uuid(),
      changes: rawBlueprintNodeSchema.partial().omit({ id: true }),
    })
    .strict(),
  z
    .object({
      op: z.literal("moveNode"),
      nodeId: z.string().uuid(),
      newParentId: z.string().uuid().nullable(),
    })
    .strict(),
  z
    .object({
      op: z.literal("removeNode"),
      nodeId: z.string().uuid(),
    })
    .strict(),
  z
    .object({
      op: z.literal("addDependency"),
      dependency: blueprintDependencySchema,
    })
    .strict(),
  z
    .object({
      op: z.literal("removeDependency"),
      fromId: z.string().uuid(),
      toId: z.string().uuid(),
    })
    .strict(),
]);

export const blueprintPatchOpSchema = z.preprocess((val: unknown) => {
  if (!val || typeof val !== "object") return val;
  const copy = { ...(val as Record<string, unknown>) };

  let op = copy.op ?? copy.operation ?? copy.action;
  if (op === "add" || op === "create" || op === "add_node") op = "addNode";
  if (op === "update" || op === "edit" || op === "update_node" || op === "modify") op = "updateNode";
  if (op === "remove" || op === "delete" || op === "remove_node") op = "removeNode";
  if (op === "move" || op === "move_node") op = "moveNode";
  if (op === "add_dependency" || op === "addDep") op = "addDependency";
  if (op === "remove_dependency" || op === "removeDep") op = "removeDependency";

  copy.op = op;
  delete copy.operation;
  delete copy.action;

  if (op === "addNode") {
    const rawNode = (copy.node ?? copy) as Record<string, unknown>;
    const cleanNode = { ...rawNode };
    if (!cleanNode.decisionState && cleanNode.status) {
      cleanNode.decisionState = cleanNode.status;
    }
    delete cleanNode.status;
    copy.node = cleanNode;
  }

  if (op === "updateNode") {
    if (!copy.nodeId && copy.id) copy.nodeId = copy.id;
    if (!copy.nodeId && copy.node && typeof (copy.node as Record<string, unknown>).id === "string") {
      copy.nodeId = (copy.node as Record<string, unknown>).id;
    }
    const rawChanges = (copy.changes ?? copy.patch ?? copy.node ?? {}) as Record<string, unknown>;
    const cleanChanges: Record<string, unknown> = { ...rawChanges };
    if (!cleanChanges.decisionState && cleanChanges.status) {
      cleanChanges.decisionState = cleanChanges.status;
    }
    delete cleanChanges.status;
    delete cleanChanges.id;
    copy.changes = cleanChanges;
    delete copy.patch;
    delete copy.node;
  }

  if (op === "removeNode") {
    if (!copy.nodeId && copy.id) copy.nodeId = copy.id;
    if (!copy.nodeId && copy.node && typeof (copy.node as Record<string, unknown>).id === "string") {
      copy.nodeId = (copy.node as Record<string, unknown>).id;
    }
  }

  return copy;
}, rawBlueprintPatchOpSchema);

export type BlueprintPatchOp = z.infer<typeof rawBlueprintPatchOpSchema>;
export type BlueprintPatchOperation = BlueprintPatchOp;

const rawIdeaNormalizationOutputSchema = z
  .object({
    normalizedTitle: z.string().min(1),
    summary: z.string().min(1),
    targetUser: z.string().min(1),
    primaryProblem: z.string().min(1),
    suggestedSubtype: projectSubtypeSchema,
    initialNodes: z.array(blueprintNodeSchema),
    initialDependencies: z.array(blueprintDependencySchema).default([]),
    firstQuestion: adaptiveQuestionSchema,
    readiness: readinessScoreSchema,
  })
  .strict();

export const ideaNormalizationOutputSchema = z.preprocess((val: unknown) => {
  if (!val || typeof val !== "object") return val;
  const copy = { ...(val as Record<string, unknown>) };

  if (!copy.normalizedTitle && copy.title) copy.normalizedTitle = copy.title;
  if (!copy.normalizedTitle || typeof copy.normalizedTitle !== "string") {
    copy.normalizedTitle = "Software Solution";
  }
  delete copy.title;

  if (!copy.primaryProblem && copy.problem) copy.primaryProblem = copy.problem;
  if (!copy.primaryProblem || typeof copy.primaryProblem !== "string") {
    copy.primaryProblem = "Membantu menyelesaikan alur kerja pengguna.";
  }
  delete copy.problem;

  if (!copy.summary || typeof copy.summary !== "string") {
    copy.summary = "Aplikasi software untuk mengoptimalkan operasional dan alur kerja.";
  }
  if (!copy.targetUser || typeof copy.targetUser !== "string") {
    copy.targetUser = "Pengguna umum / tim profesional";
  }

  if (!copy.suggestedSubtype && copy.subtype) copy.suggestedSubtype = copy.subtype;
  if (
    !copy.suggestedSubtype ||
    !["saas_web", "dashboard_internal", "ecommerce_pos", "landing_company", "community_content", "custom"].includes(
      copy.suggestedSubtype as string,
    )
  ) {
    copy.suggestedSubtype = "custom";
  }
  delete copy.subtype;

  if (!copy.initialNodes && copy.nodes) copy.initialNodes = copy.nodes;
  if (!Array.isArray(copy.initialNodes) || copy.initialNodes.length === 0) {
    copy.initialNodes = [
      {
        id: crypto.randomUUID(),
        title: copy.normalizedTitle as string,
        type: "product",
        decisionState: "assumed",
        priority: "must",
        deliveryPhase: "mvp",
        parentId: null,
        dependencyIds: [],
        sourceAnswerIds: [],
        visibility: "basic",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
  }
  delete copy.nodes;

  if (!copy.initialDependencies && copy.dependencies) copy.initialDependencies = copy.dependencies;
  if (!Array.isArray(copy.initialDependencies)) copy.initialDependencies = [];
  delete copy.dependencies;

  return copy;
}, rawIdeaNormalizationOutputSchema);
export type IdeaNormalizationOutput = z.infer<
  typeof rawIdeaNormalizationOutputSchema
>;

const rawQuestionSelectionOutputSchema = z
  .object({
    readiness: readinessScoreSchema,
    criticalGaps: z.array(z.string()),
    contradictions: z.array(z.string()).default([]),
    nextQuestion: adaptiveQuestionSchema.nullable(),
    blueprintPatch: z.array(blueprintPatchOpSchema).default([]),
    unresolvedAdditions: z.array(unresolvedDecisionSchema).default([]),
  })
  .strict();

export const questionSelectionOutputSchema = z.preprocess((val: unknown) => {
  if (!val || typeof val !== "object") return val;
  const copy = { ...(val as Record<string, unknown>) };

  if (Array.isArray(copy.blueprintPatch)) {
    const validPatches: unknown[] = [];
    for (const item of copy.blueprintPatch) {
      const parsed = blueprintPatchOpSchema.safeParse(item);
      if (parsed.success) {
        validPatches.push(parsed.data);
      }
    }
    copy.blueprintPatch = validPatches;
  } else {
    copy.blueprintPatch = [];
  }

  if (!Array.isArray(copy.criticalGaps)) copy.criticalGaps = [];
  if (!Array.isArray(copy.contradictions)) copy.contradictions = [];
  if (!Array.isArray(copy.unresolvedAdditions)) copy.unresolvedAdditions = [];

  return copy;
}, rawQuestionSelectionOutputSchema);

export type QuestionSelectionOutput = z.infer<
  typeof rawQuestionSelectionOutputSchema
>;

export const answerInputSchema = z
  .object({
    selectedOptionIds: z.array(z.string().min(1)).optional(),
    customText: z.string().nullable().optional(),
  })
  .strict();
export type AnswerInput = z.infer<typeof answerInputSchema>;

export const submitAnswerInputSchema = z
  .object({
    questionId: z.string().min(1),
    answer: answerInputSchema,
    decisionState: decisionStateSchema,
  })
  .strict();
export type SubmitAnswerInput = z.infer<typeof submitAnswerInputSchema>;

import { PlanningSessionStatus } from "../domain/stateMachine";

export const planningSessionStatusSchema: z.ZodType<PlanningSessionStatus> =
  z.enum([
    "active",
    "ready",
    "finalizing",
    "completed",
    "abandoned",
    "failed",
  ]);

export const planningSessionRecordSchema = z
  .object({
    id: z.string().uuid(),
    projectId: z.string().uuid(),
    ownerId: z.string().uuid(),
    status: planningSessionStatusSchema,
    ideaText: z.string().min(1),
    normalizedContext: z.record(z.unknown()),
    currentBlueprint: blueprintSchema,
    readiness: readinessScoreSchema,
    unresolvedDecisions: z.array(unresolvedDecisionSchema),
    currentQuestion: adaptiveQuestionSchema.nullable(),
    questionBudget: z.number().int().positive(),
    questionsAsked: z.number().int().nonnegative(),
    fundingSource: z.enum(["hosted", "byok"]),
    createdAt: z.string().datetime({ offset: true }),
    updatedAt: z.string().datetime({ offset: true }),
    completedAt: z.string().datetime({ offset: true }).nullable(),
  })
  .strict();
export type PlanningSessionRecord = z.infer<typeof planningSessionRecordSchema>;

export const answerRecordSchema = z
  .object({
    id: z.string().uuid(),
    planningSessionId: z.string().uuid(),
    ownerId: z.string().uuid(),
    questionId: z.string().min(1),
    questionSnapshot: adaptiveQuestionSchema,
    answer: answerInputSchema,
    decisionState: decisionStateSchema,
    createdAt: z.string().datetime({ offset: true }),
    updatedAt: z.string().datetime({ offset: true }),
  })
  .strict();
export type AnswerRecord = z.infer<typeof answerRecordSchema>;

export const planningSessionDetailResponseSchema = z
  .object({
    session: planningSessionRecordSchema,
    answersHistory: z.array(answerRecordSchema),
  })
  .strict();
export type PlanningSessionDetailResponse = z.infer<
  typeof planningSessionDetailResponseSchema
>;

// Used by POST /planning-sessions route
export const startPlanningSessionInputSchema = z
  .object({ idea: z.string().min(1).max(20000) })
  .strict();
export type StartPlanningSessionInput = z.infer<
  typeof startPlanningSessionInputSchema
>;

// Used by PATCH /blueprint route
export const manualBlueprintPatchInputSchema = z
  .object({
    sessionId: z.string().uuid(),
    operations: z.array(blueprintPatchOpSchema).default([]),
  })
  .strict();
export type ManualBlueprintPatchInput = z.infer<
  typeof manualBlueprintPatchInputSchema
>;

// Used by POST /review route (AI response schema for review endpoint)
export const sessionReviewOutputSchema = z
  .object({
    readiness: readinessScoreSchema,
    unresolved: z.array(unresolvedDecisionSchema),
    summary: z.string(),
  })
  .strict();
export type SessionReviewOutput = z.infer<typeof sessionReviewOutputSchema>;

