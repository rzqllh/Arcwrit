import { describe, expect, it } from "vitest";
import communityForumFixture from "./fixtures/ai-golden/community.developer-forum.fixture.json";
import customFitnessFixture from "./fixtures/ai-golden/custom.fitness-booking.fixture.json";
import dashboardInventoryFixture from "./fixtures/ai-golden/dashboard.internal-inventory.fixture.json";
import ecommercePosFixture from "./fixtures/ai-golden/ecommerce.pos-coffee-shop.fixture.json";
import landingConsultingFixture from "./fixtures/ai-golden/landing.consulting-company.fixture.json";
import saasHabitTrackerFixture from "./fixtures/ai-golden/saas.habit-tracker.fixture.json";
import { aiFixtureSchema } from "./fixtures/fixtureSchema";

describe("AI golden fixture schemas (6 launch subtypes)", () => {
  const goldenFixtures = [
    { name: "saas_web", fixture: saasHabitTrackerFixture },
    { name: "dashboard_internal", fixture: dashboardInventoryFixture },
    { name: "ecommerce_pos", fixture: ecommercePosFixture },
    { name: "landing_company", fixture: landingConsultingFixture },
    { name: "community_content", fixture: communityForumFixture },
    { name: "custom", fixture: customFitnessFixture },
  ];

  it("validates all 6 launch subtype golden fixtures against aiFixtureSchema", () => {
    expect(goldenFixtures).toHaveLength(6);
    for (const { name, fixture } of goldenFixtures) {
      const result = aiFixtureSchema.safeParse(fixture);
      expect(
        result.success,
        `Fixture for subtype ${name} failed schema validation: ${JSON.stringify(
          result.error?.issues,
        )}`,
      ).toBe(true);
    }
  });

  it("rejects unknown fixture fields across golden fixtures", () => {
    const invalidFixture = {
      ...saasHabitTrackerFixture,
      expectedImplementation: "Generated application source code",
    };

    expect(aiFixtureSchema.safeParse(invalidFixture).success).toBe(false);
  });
});
