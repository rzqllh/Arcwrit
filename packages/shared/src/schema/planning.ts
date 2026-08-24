import { z } from "zod";
import {
  blueprintDependencySchema,
  blueprintNodeSchema,
  blueprintSchema,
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

export const adaptiveQuestionSchema = z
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
export type AdaptiveQuestion = z.infer<typeof adaptiveQuestionSchema>;

export const readinessDimensionSchema = z
  .object({
    dimension: z.string().min(1),
    score: z.number().min(0).max(1),
    resolved: z.boolean(),
    notes: z.string(),
  })
  .strict();
export type ReadinessDimension = z.infer<typeof readinessDimensionSchema>;

export const readinessScoreSchema = z
  .object({
    overall: z.number().min(0).max(1),
    readyForGeneration: z.boolean(),
    dimensions: z.array(readinessDimensionSchema),
    criticalGaps: z.array(z.string()),
    unresolvedCount: z.number().int().min(0),
  })
  .strict();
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

export const blueprintPatchOpSchema = z.discriminatedUnion("op", [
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
      changes: blueprintNodeSchema.partial().omit({ id: true }),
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
export type BlueprintPatchOp = z.infer<typeof blueprintPatchOpSchema>;
export type BlueprintPatchOperation = BlueprintPatchOp;

export const ideaNormalizationOutputSchema = z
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
export type IdeaNormalizationOutput = z.infer<
  typeof ideaNormalizationOutputSchema
>;

export const questionSelectionOutputSchema = z
  .object({
    readiness: readinessScoreSchema,
    criticalGaps: z.array(z.string()),
    contradictions: z.array(z.string()).default([]),
    nextQuestion: adaptiveQuestionSchema.nullable(),
    blueprintPatch: z.array(blueprintPatchOpSchema).default([]),
    unresolvedAdditions: z.array(unresolvedDecisionSchema).default([]),
  })
  .strict();
export type QuestionSelectionOutput = z.infer<
  typeof questionSelectionOutputSchema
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

