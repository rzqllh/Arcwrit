import { describe, expect, it } from "vitest";
import aiFixture from "./fixtures/ai-golden/saas.habit-tracker.fixture.json";
import { aiFixtureSchema } from "./fixtures/fixtureSchema";

describe("AI golden fixture schema", () => {
  it("validates the checked-in habit tracker fixture", () => {
    expect(aiFixtureSchema.safeParse(aiFixture).success).toBe(true);
  });

  it("rejects unknown fixture fields", () => {
    const invalidFixture = {
      ...aiFixture,
      expectedImplementation: "Generated application source code",
    };

    expect(aiFixtureSchema.safeParse(invalidFixture).success).toBe(false);
  });
});
