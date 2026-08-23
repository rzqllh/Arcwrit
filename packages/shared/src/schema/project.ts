import { z } from "zod";

import { ENTITLEMENTS } from "../domain/entitlements";

export const projectSubtypeSchema = z.enum([
  "saas_web",
  "dashboard_internal",
  "ecommerce_pos",
  "landing_company",
  "community_content",
  "custom",
]);

export const projectStatusSchema = z.enum([
  "draft",
  "planning",
  "ready",
  "archived",
]);

export const planningDepthSchema = z.enum(["quick", "standard", "deep"]);
export const engineeringStyleSchema = z.enum([
  "lean",
  "balanced",
  "rigorous",
]);
export const outputLanguageSchema = z.enum(["id", "en"]);

export const projectSchema = z
  .object({
    id: z.string().uuid(),
    ownerId: z.string().uuid(),
    name: z.string().trim().min(1),
    slug: z
      .string()
      .min(1)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    subtype: projectSubtypeSchema,
    status: projectStatusSchema,
    planningDepth: planningDepthSchema,
    engineeringStyle: engineeringStyleSchema,
    outputLanguage: outputLanguageSchema,
    currentRevisionId: z.string().uuid().nullable(),
    createdAt: z.string().datetime({ offset: true }),
    updatedAt: z.string().datetime({ offset: true }),
    archivedAt: z.string().datetime({ offset: true }).nullable(),
  })
  .strict()
  .superRefine((project, context) => {
    if (project.status === "archived" && project.archivedAt === null) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["archivedAt"],
        message: "Archived projects require archivedAt",
      });
    }
    if (project.status !== "archived" && project.archivedAt !== null) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["archivedAt"],
        message: "Active projects cannot have archivedAt",
      });
    }
  });

export const createProjectInputSchema = z
  .object({
    name: z.string().trim().min(1),
    subtype: projectSubtypeSchema,
    planningDepth: planningDepthSchema.default("standard"),
    engineeringStyle: engineeringStyleSchema.default("balanced"),
    outputLanguage: outputLanguageSchema.default("id"),
  })
  .strict();

export const updateProjectInputSchema = createProjectInputSchema
  .partial()
  .refine((input) => Object.keys(input).length > 0, {
    message: "At least one project field is required",
  });

export const projectListResponseSchema = z
  .object({
    projects: z.array(projectSchema),
    activeCount: z.number().int().nonnegative(),
    activeLimit: z.literal(ENTITLEMENTS.BASIC_ACTIVE_PROJECTS_LIMIT),
  })
  .strict()
  .superRefine((result, context) => {
    const actualActiveCount = result.projects.filter(
      (project) => project.status !== "archived",
    ).length;
    if (result.activeCount !== actualActiveCount) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["activeCount"],
        message: "activeCount must match non-archived projects",
      });
    }
    if (result.activeCount > result.activeLimit) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["activeCount"],
        message: "activeCount exceeds the Basic project limit",
      });
    }
  });

export type Project = z.infer<typeof projectSchema>;
export type ProjectSubtype = z.infer<typeof projectSubtypeSchema>;
export type PlanningDepth = z.infer<typeof planningDepthSchema>;
export type EngineeringStyle = z.infer<typeof engineeringStyleSchema>;
export type OutputLanguage = z.infer<typeof outputLanguageSchema>;
export type CreateProjectInput = z.infer<typeof createProjectInputSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectInputSchema>;
export type ProjectListResponse = z.infer<typeof projectListResponseSchema>;
