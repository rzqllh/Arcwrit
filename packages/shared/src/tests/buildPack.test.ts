import { describe, it, expect } from "vitest";
import { basicBuildPackSchema, proBuildPackSchema } from "../schema/buildPack";
import basicPack from "./fixtures/build-packs/basic.habit-tracker.pack.json";
import proPack from "./fixtures/build-packs/pro.ecommerce-pos.pack.json";

describe("Build Pack Schemas", () => {
  it("validates a valid Basic Build Pack", () => {
    const result = basicBuildPackSchema.safeParse(basicPack);
    expect(result.success).toBe(true);
  });

  it("validates a valid Pro Build Pack", () => {
    const result = proBuildPackSchema.safeParse(proPack);
    expect(result.success).toBe(true);
  });

  it("strictly rejects Pro-exclusive fields in Basic Build Pack", () => {
    const invalidBasicPack = {
      ...basicPack,
      apiContracts: [
        {
          endpoint: "/api/v1/test",
          method: "GET",
          description: "Test API",
          permissions: [],
        },
      ],
    };
    const result = basicBuildPackSchema.safeParse(invalidBasicPack);
    expect(result.success).toBe(false);
  });

  it("rejects Pro-exclusive entity fields nested in a Basic Build Pack", () => {
    const invalidBasicPack = structuredClone(basicPack);
    Object.assign(invalidBasicPack.dataModel.entities[0], {
      fields: [
        {
          name: "id",
          type: "uuid",
          required: true,
        },
      ],
    });

    expect(basicBuildPackSchema.safeParse(invalidBasicPack).success).toBe(
      false,
    );
  });

  it("rejects Pro visibility on nodes in a Basic Build Pack", () => {
    const invalidBasicPack = structuredClone(basicPack);
    invalidBasicPack.blueprint.nodes[0].visibility = "pro";

    expect(basicBuildPackSchema.safeParse(invalidBasicPack).success).toBe(
      false,
    );
  });

  it("rejects unknown fields nested in canonical objects", () => {
    const invalidProPack = structuredClone(proPack);
    Object.assign(invalidProPack.screens[0], {
      generatedSummary: "Not canonical",
    });

    expect(proBuildPackSchema.safeParse(invalidProPack).success).toBe(false);
  });

  it("requires structured screen behavior and role-permission assignments", () => {
    const screenWithoutBehavior = structuredClone(proPack);
    const flatPermissions = structuredClone(proPack);
    Reflect.deleteProperty(screenWithoutBehavior.screens[0], "behaviors");
    Object.assign(flatPermissions, { permissions: ["pos:cashier"] });

    expect(proBuildPackSchema.safeParse(screenWithoutBehavior).success).toBe(
      false,
    );
    expect(proBuildPackSchema.safeParse(flatPermissions).success).toBe(false);
  });

  it("rejects unstructured decision register entries", () => {
    const invalidProPack = {
      ...structuredClone(proPack),
      decisionRegister: [
        {
          id: "decision-payment-mode",
          contradicted: true,
        },
      ],
    };

    expect(proBuildPackSchema.safeParse(invalidProPack).success).toBe(false);
  });

  it("requires a selected value for confirmed decisions", () => {
    const invalidBasicPack = {
      ...structuredClone(basicPack),
      decisionRegister: [
        {
          id: "decision-platform",
          topic: "platform",
          state: "confirmed",
          relatedSelections: [],
        },
      ],
    };

    expect(basicBuildPackSchema.safeParse(invalidBasicPack).success).toBe(
      false,
    );
  });

  it("requires the mandatory detailed PRD in a Pro Build Pack", () => {
    const invalidProPack = structuredClone(proPack);
    Reflect.deleteProperty(invalidProPack.brief, "deepPrd");

    expect(proBuildPackSchema.safeParse(invalidProPack).success).toBe(false);
  });

  it("requires Basic stack, relationship, and project-instruction sections", () => {
    const validBasicPack = structuredClone(basicPack);
    const withoutStack = structuredClone(validBasicPack);
    const withoutRelationships = structuredClone(validBasicPack);
    const withoutInstructions = structuredClone(validBasicPack);
    Reflect.deleteProperty(withoutStack, "recommendedStack");
    Reflect.deleteProperty(withoutRelationships.dataModel, "relationships");
    Reflect.deleteProperty(withoutInstructions, "projectInstructions");

    expect(basicBuildPackSchema.safeParse(withoutStack).success).toBe(false);
    expect(basicBuildPackSchema.safeParse(withoutRelationships).success).toBe(
      false,
    );
    expect(basicBuildPackSchema.safeParse(withoutInstructions).success).toBe(
      false,
    );
  });
});
