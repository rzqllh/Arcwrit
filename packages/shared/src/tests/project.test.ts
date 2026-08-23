import { describe, expect, it } from "vitest";

import {
  createProjectInputSchema,
  projectListResponseSchema,
  projectSchema,
  updateProjectInputSchema,
} from "../schema/project";

const project = {
  id: "4deec2d8-e83e-4c6e-974a-1918af52bba7",
  ownerId: "271a583a-92ca-45d7-a1ab-e1bb9cb92065",
  name: "Kasir Kedai",
  slug: "kasir-kedai-4deec2d8",
  subtype: "ecommerce_pos",
  status: "draft",
  planningDepth: "standard",
  engineeringStyle: "balanced",
  outputLanguage: "id",
  currentRevisionId: null,
  createdAt: "2026-08-11T08:00:00.000Z",
  updatedAt: "2026-08-11T08:00:00.000Z",
  archivedAt: null,
} as const;

describe("project contracts", () => {
  it("accepts a complete project and rejects unknown fields", () => {
    expect(projectSchema.safeParse(project).success).toBe(true);
    expect(
      projectSchema.safeParse({ ...project, secret: "must not leak" }).success,
    ).toBe(false);
  });

  it.each([
    ["blank name", { name: " ", subtype: "custom" }],
    ["unknown subtype", { name: "Rapi", subtype: "mobile_game" }],
    ["unknown field", { name: "Rapi", subtype: "custom", plan: "pro" }],
  ])("rejects %s in create input", (_case, input) => {
    expect(createProjectInputSchema.safeParse(input).success).toBe(false);
  });

  it("defaults project planning options without accepting an empty patch", () => {
    expect(
      createProjectInputSchema.parse({ name: "Rapi", subtype: "custom" }),
    ).toEqual({
      name: "Rapi",
      subtype: "custom",
      planningDepth: "standard",
      engineeringStyle: "balanced",
      outputLanguage: "id",
    });
    expect(updateProjectInputSchema.safeParse({}).success).toBe(false);
  });

  it("rejects inconsistent project list metadata", () => {
    expect(
      projectListResponseSchema.safeParse({
        projects: [project],
        activeCount: 4,
        activeLimit: 3,
      }).success,
    ).toBe(false);
  });
});
