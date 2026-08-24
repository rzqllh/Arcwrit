import { z } from "zod";

export type JsonValue =
  string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

export const jsonValueSchema: z.ZodType<JsonValue> = z.lazy(() =>
  z.union([
    z.string(),
    z.number(),
    z.boolean(),
    z.null(),
    z.array(jsonValueSchema),
    z.record(jsonValueSchema),
  ]),
);

export const metaSchema = z
  .object({
    schemaVersion: z.string().min(1),
    packLevel: z.enum(["basic", "pro"]),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export const productBriefSchema = z
  .object({
    problem: z.string().min(1),
    targetUser: z.string().min(1),
    proposedSolution: z.string().min(1),
    firstSuccessAction: z.string().min(1),
  })
  .strict();

export const scopeSchema = z
  .object({
    inScope: z.array(z.string().min(1)),
    outOfScope: z.array(z.string().min(1)),
  })
  .strict();

export const rawBlueprintNodeSchema = z
  .object({
    id: z.string().uuid(),
    title: z.string().min(1),
    description: z.string().min(1).optional(),
    type: z.enum(["product", "module", "feature", "subfeature"]),
    decisionState: z.enum(["confirmed", "assumed", "unresolved"]),
    priority: z.enum(["must", "should", "could", "wont_now"]),
    deliveryPhase: z.string().min(1),
    parentId: z.string().uuid().nullable(),
    dependencyIds: z.array(z.string().uuid()),
    sourceAnswerIds: z.array(z.string().min(1)),
    visibility: z.enum(["basic", "pro"]),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export const blueprintNodeSchema = z.preprocess((val: unknown) => {
  if (!val || typeof val !== "object") return val;
  const raw = val as Record<string, unknown>;
  const copy: Record<string, unknown> = { ...raw };

  // status -> decisionState mapping
  if (!copy.decisionState && copy.status) {
    copy.decisionState = copy.status;
  }
  delete copy.status;

  // priority coercion
  if (copy.priority === "high" || copy.priority === "critical") copy.priority = "must";
  else if (copy.priority === "medium" || copy.priority === "normal") copy.priority = "should";
  else if (copy.priority === "low") copy.priority = "could";
  else if (!copy.priority || !["must", "should", "could", "wont_now"].includes(copy.priority as string)) {
    copy.priority = "must";
  }

  // visibility coercion
  if (copy.visibility === "public" || copy.visibility === "all") copy.visibility = "basic";
  else if (copy.visibility === "private" || copy.visibility === "hidden") copy.visibility = "pro";
  else if (!copy.visibility || !["basic", "pro"].includes(copy.visibility as string)) {
    copy.visibility = "basic";
  }

  // decisionState coercion
  if (copy.decisionState === "done" || copy.decisionState === "active") copy.decisionState = "confirmed";
  else if (copy.decisionState === "rejected" || copy.decisionState === "draft" || copy.decisionState === "pending") copy.decisionState = "unresolved";
  else if (!copy.decisionState || !["confirmed", "assumed", "unresolved"].includes(copy.decisionState as string)) {
    copy.decisionState = "assumed";
  }

  // type coercion
  if (!copy.type || !["product", "module", "feature", "subfeature"].includes(copy.type as string)) {
    copy.type = copy.parentId ? "feature" : "product";
  }

  // id / uuid validation fallback
  if (
    !copy.id ||
    typeof copy.id !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(copy.id)
  ) {
    copy.id = crypto.randomUUID();
  }

  // parentId uuid fallback
  if (
    copy.parentId &&
    typeof copy.parentId === "string" &&
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(copy.parentId)
  ) {
    copy.parentId = null;
  }

  // title & description fallbacks
  if (typeof copy.title !== "string" || !copy.title.trim()) copy.title = "Fitur Baru";
  if (typeof copy.description !== "string" || !copy.description.trim()) {
    copy.description = copy.title;
  }

  // dates & arrays
  if (!copy.createdAt || typeof copy.createdAt !== "string") copy.createdAt = new Date().toISOString();
  if (!copy.updatedAt || typeof copy.updatedAt !== "string") copy.updatedAt = new Date().toISOString();
  if (!copy.deliveryPhase || typeof copy.deliveryPhase !== "string") copy.deliveryPhase = "mvp";
  if (!Array.isArray(copy.dependencyIds)) copy.dependencyIds = [];
  if (!Array.isArray(copy.sourceAnswerIds)) copy.sourceAnswerIds = [];

  // Strip all non-schema keys to satisfy .strict()
  const allowedKeys = new Set([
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
  ]);

  const cleanNode: Record<string, unknown> = {};
  for (const key of allowedKeys) {
    cleanNode[key] = copy[key];
  }

  return cleanNode;
}, rawBlueprintNodeSchema);

export const basicBlueprintNodeSchema = rawBlueprintNodeSchema.extend({
  visibility: z.literal("basic"),
});

export const rawBlueprintDependencySchema = z
  .object({
    fromId: z.string().uuid(),
    toId: z.string().uuid(),
    type: z.enum(["blocks", "requires", "related"]),
  })
  .strict();

export const blueprintDependencySchema = z.preprocess((val: unknown) => {
  if (!val || typeof val !== "object") return val;
  const copy = { ...(val as Record<string, unknown>) };

  if (!copy.type || !["blocks", "requires", "related"].includes(copy.type as string)) {
    copy.type = "requires";
  }

  if (
    !copy.fromId ||
    typeof copy.fromId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(copy.fromId)
  ) {
    copy.fromId = crypto.randomUUID();
  }

  if (
    !copy.toId ||
    typeof copy.toId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(copy.toId)
  ) {
    copy.toId = crypto.randomUUID();
  }

  return copy;
}, rawBlueprintDependencySchema);

export const blueprintSchema = z
  .object({
    nodes: z.array(blueprintNodeSchema),
    dependencies: z.array(blueprintDependencySchema),
  })
  .strict();

export const basicBlueprintSchema = blueprintSchema.extend({
  nodes: z.array(basicBlueprintNodeSchema),
});

export type BlueprintNode = z.infer<typeof rawBlueprintNodeSchema>;
export type BasicBlueprintNode = z.infer<typeof basicBlueprintNodeSchema>;
export type BlueprintDependency = z.infer<typeof blueprintDependencySchema>;
export type BlueprintNodeType = BlueprintNode["type"];
export type BlueprintPriority = BlueprintNode["priority"];
export type Blueprint = z.infer<typeof blueprintSchema>;
export type BasicBlueprint = z.infer<typeof basicBlueprintSchema>;

export const basicEntitySchema = z
  .object({
    name: z.string().min(1),
    description: z.string().min(1),
  })
  .strict();

export const stackRecommendationSchema = z
  .object({
    id: z.string().min(1),
    technology: z.string().min(1),
    purpose: z.string().min(1),
    rationale: z.string().min(1),
  })
  .strict();
export type StackRecommendation = z.infer<typeof stackRecommendationSchema>;

export const dataRelationshipSchema = z
  .object({
    id: z.string().min(1),
    fromEntity: z.string().min(1),
    toEntity: z.string().min(1),
    type: z.enum(["one_to_one", "one_to_many", "many_to_many"]),
  })
  .strict();

export const projectInstructionsSchema = z
  .object({
    principles: z.array(z.string().min(1)).min(1),
    scopeBoundaries: z.array(z.string().min(1)).min(1),
    verificationCommands: z.array(z.string().min(1)).min(1),
  })
  .strict();

export const deliveryPhaseSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    description: z.string().min(1),
  })
  .strict();

export const acceptanceCriterionSchema = z
  .object({
    id: z.string().min(1),
    statement: z.string().min(1),
  })
  .strict();

export const deliveryTaskSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    description: z.string().min(1),
    phaseId: z.string().min(1),
    sourceRequirementRefs: z.array(z.string().min(1)).min(1),
    acceptanceCriteria: z.array(acceptanceCriterionSchema).min(1),
  })
  .strict();

export const deliverySchema = z
  .object({
    phases: z.array(deliveryPhaseSchema).min(1),
    tasks: z.array(deliveryTaskSchema),
  })
  .strict();

export const decisionSelectionSchema = z
  .object({
    sourceRef: z.string().min(1),
    value: jsonValueSchema,
  })
  .strict();

const resolvedDecisionFields = {
  id: z.string().min(1),
  topic: z.string().min(1),
  selectedValue: jsonValueSchema,
  relatedSelections: z.array(decisionSelectionSchema),
};

export const decisionSchema = z.discriminatedUnion("state", [
  z
    .object({ ...resolvedDecisionFields, state: z.literal("confirmed") })
    .strict(),
  z.object({ ...resolvedDecisionFields, state: z.literal("assumed") }).strict(),
  z
    .object({
      id: z.string().min(1),
      topic: z.string().min(1),
      state: z.literal("unresolved"),
      relatedSelections: z.array(decisionSelectionSchema),
    })
    .strict(),
]);

export const unresolvedItemSchema = z
  .object({
    id: z.string().min(1),
    topic: z.string().min(1),
    reason: z.string().min(1),
    sourceRefs: z.array(z.string().min(1)),
  })
  .strict();

export const basicBuildPackSchema = z
  .object({
    meta: metaSchema.extend({ packLevel: z.literal("basic") }),
    brief: productBriefSchema,
    scope: scopeSchema,
    recommendedStack: z.array(stackRecommendationSchema).min(1),
    blueprint: basicBlueprintSchema,
    dataModel: z
      .object({
        entities: z.array(basicEntitySchema),
        relationships: z.array(dataRelationshipSchema),
      })
      .strict(),
    delivery: deliverySchema,
    projectInstructions: projectInstructionsSchema,
    decisionRegister: z.array(decisionSchema),
    unresolved: z.array(unresolvedItemSchema),
  })
  .strict();

export const proEntityFieldSchema = z
  .object({
    name: z.string().min(1),
    type: z.string().min(1),
    required: z.boolean(),
    primaryKey: z.boolean().optional(),
    foreignKey: z.string().min(1).optional(),
  })
  .strict();

export const proEntitySchema = basicEntitySchema.extend({
  fields: z.array(proEntityFieldSchema),
});

export const apiContractSchema = z
  .object({
    endpoint: z.string().min(1),
    method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]),
    description: z.string().min(1),
    permissions: z.array(z.string().min(1)),
    requestSchema: z.record(jsonValueSchema).optional(),
    responseSchema: z.record(jsonValueSchema).optional(),
  })
  .strict();

export const requirementSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    description: z.string().min(1),
    sourceFeatureIds: z.array(z.string().uuid()),
  })
  .strict();

export const testingScenarioSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    sourceRequirementRefs: z.array(z.string().min(1)),
  })
  .strict();

export const testingSchema = z
  .object({
    strategy: z.string().min(1),
    criticalScenarios: z.array(testingScenarioSchema),
  })
  .strict();

export const journeySchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    steps: z.array(
      z
        .object({
          id: z.string().min(1),
          actor: z.string().min(1),
          action: z.string().min(1),
          outcome: z.string().min(1).optional(),
        })
        .strict(),
    ),
    sourceRequirementRefs: z.array(z.string().min(1)),
  })
  .strict();

export const screenBehaviorSchema = z
  .object({
    id: z.string().min(1),
    trigger: z.string().min(1),
    outcome: z.string().min(1),
    sourceRequirementRefs: z.array(z.string().min(1)).min(1),
  })
  .strict();

export const screenSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    entitiesUsed: z.array(z.string().min(1)),
    behaviors: z.array(screenBehaviorSchema).min(1),
  })
  .strict();

export const rolePermissionAssignmentSchema = z
  .object({
    roleId: z.string().min(1),
    roleName: z.string().min(1),
    permissionIds: z.array(z.string().min(1)).min(1),
  })
  .strict();

export const architectureDecisionSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    status: z.enum(["proposed", "accepted", "superseded"]),
    context: z.string().min(1),
    decision: z.string().min(1),
    consequences: z.array(z.string().min(1)),
    sourceRequirementRefs: z.array(z.string().min(1)),
  })
  .strict();

export const taskDependencySchema = z
  .object({
    fromTaskId: z.string().min(1),
    toTaskId: z.string().min(1),
  })
  .strict();

export const readinessCheckSchema = z
  .object({
    id: z.string().min(1),
    taskId: z.string().min(1),
    description: z.string().min(1),
  })
  .strict();

export const deploymentSchema = z
  .object({
    environments: z.array(
      z
        .object({
          id: z.string().min(1),
          name: z.string().min(1),
        })
        .strict(),
    ),
    notes: z.array(z.string().min(1)),
  })
  .strict();

export const observabilitySchema = z
  .object({
    signals: z.array(
      z
        .object({
          id: z.string().min(1),
          name: z.string().min(1),
          type: z.enum(["metric", "log", "trace"]),
          description: z.string().min(1),
        })
        .strict(),
    ),
  })
  .strict();

export const proBuildPackSchema = z
  .object({
    meta: metaSchema.extend({ packLevel: z.literal("pro") }),
    brief: productBriefSchema.extend({ deepPrd: z.string().min(1) }),
    users: z.array(z.string().min(1)),
    glossary: z.array(
      z
        .object({
          term: z.string().min(1),
          definition: z.string().min(1),
        })
        .strict(),
    ),
    scope: scopeSchema,
    recommendedStack: z.array(stackRecommendationSchema).min(1),
    blueprint: blueprintSchema,
    journeys: z.array(journeySchema),
    screens: z.array(screenSchema),
    dataModel: z
      .object({
        entities: z.array(proEntitySchema),
        relationships: z.array(dataRelationshipSchema),
      })
      .strict(),
    apiContracts: z.array(apiContractSchema),
    permissions: z.array(rolePermissionAssignmentSchema).min(1),
    businessRules: z.array(requirementSchema),
    edgeCases: z.array(requirementSchema),
    nonFunctionalRequirements: z.array(requirementSchema),
    securityRequirements: z.array(requirementSchema),
    privacyRequirements: z.array(requirementSchema),
    architectureDecisions: z.array(architectureDecisionSchema),
    delivery: deliverySchema.extend({
      taskDependencies: z.array(taskDependencySchema),
      readinessChecks: z.array(readinessCheckSchema),
    }),
    testing: testingSchema,
    deployment: deploymentSchema,
    observability: observabilitySchema,
    projectInstructions: projectInstructionsSchema,
    decisionRegister: z.array(decisionSchema),
    unresolved: z.array(unresolvedItemSchema),
  })
  .strict();

export type BasicBuildPack = z.infer<typeof basicBuildPackSchema>;
export type ProBuildPack = z.infer<typeof proBuildPackSchema>;
export type Requirement = z.infer<typeof requirementSchema>;
export type CanonicalDecision = z.infer<typeof decisionSchema>;
