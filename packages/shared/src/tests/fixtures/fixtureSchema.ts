import { z } from "zod";

export const aiFixtureSchema = z
  .object({
    initialIdea: z.string(),
    expectedCriticalQuestions: z.array(z.string()),
    forbiddenAssumptions: z.array(z.string()),
    minimumBlueprintNodes: z.array(
      z
        .object({
          type: z.enum(["product", "module", "feature", "subfeature"]),
          titleSubstring: z.string(),
        })
        .strict(),
    ),
    expectedUnresolved: z.array(z.string()),
    expectedCriticalGaps: z.array(z.string()),
    expectedDecisionStates: z.array(
      z
        .object({
          nodeIdRef: z.string(),
          expectedState: z.enum(["confirmed", "assumed", "unresolved"]),
        })
        .strict(),
    ),
    canonicalSchemaAssertions: z.array(z.string()),
    traceabilityChecks: z.array(z.string()),
  })
  .strict();

export type AiFixture = z.infer<typeof aiFixtureSchema>;
