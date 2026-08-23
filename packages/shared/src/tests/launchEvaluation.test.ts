import { describe, expect, it } from "vitest";
import communityForumFixture from "./fixtures/ai-golden/community.developer-forum.fixture.json";
import customFitnessFixture from "./fixtures/ai-golden/custom.fitness-booking.fixture.json";
import dashboardInventoryFixture from "./fixtures/ai-golden/dashboard.internal-inventory.fixture.json";
import ecommercePosFixture from "./fixtures/ai-golden/ecommerce.pos-coffee-shop.fixture.json";
import landingConsultingFixture from "./fixtures/ai-golden/landing.consulting-company.fixture.json";
import saasHabitTrackerFixture from "./fixtures/ai-golden/saas.habit-tracker.fixture.json";
import { aiFixtureSchema } from "./fixtures/fixtureSchema";
import {
  basicBuildPackSchema,
  proBuildPackSchema,
} from "../schema/buildPack";
import {
  compileBuildPack,
} from "../domain/buildPackCompiler";
import {
  renderBuildPackToMarkdown,
} from "../renderers/markdownRenderer";
import {
  ALL_ADAPTERS,
  getAdapter,
} from "../renderers/adapters";
import {
  generateZipFileStructure,
  createZipArchive,
} from "../renderers/zipPackager";
import {
  validateBlueprint,
} from "../schema/blueprintValidation";
import {
  validateTraceability,
} from "../schema/traceabilityValidation";
import { AnswerRecord, PlanningSessionRecord } from "../schema/planning";

const NOW = "2026-08-23T00:00:00.000Z";

describe("Phase 6 — Launch Evaluation Gate: 6 Subtypes End-to-End", () => {
  const goldenFixtures = [
    { subtype: "saas_web", fixture: saasHabitTrackerFixture },
    { subtype: "dashboard_internal", fixture: dashboardInventoryFixture },
    { subtype: "ecommerce_pos", fixture: ecommercePosFixture },
    { subtype: "landing_company", fixture: landingConsultingFixture },
    { subtype: "community_content", fixture: communityForumFixture },
    { subtype: "custom", fixture: customFitnessFixture },
  ] as const;

  for (const { subtype, fixture } of goldenFixtures) {
    describe(`Launch Subtype: ${subtype}`, () => {
      const rootId = "11111111-1111-4111-8111-111111111111";
      const moduleId = "22222222-2222-4222-8222-222222222222";
      const featureId = "33333333-3333-4333-8333-333333333333";

      const blueprintNodes = [
        {
          id: rootId,
          title: fixture.minimumBlueprintNodes[0].titleSubstring,
          description: fixture.initialIdea,
          type: "product" as const,
          decisionState: "confirmed" as const,
          priority: "must" as const,
          deliveryPhase: "phase-mvp",
          parentId: null,
          dependencyIds: [],
          sourceAnswerIds: [],
          visibility: "basic" as const,
          createdAt: NOW,
          updatedAt: NOW,
        },
        {
          id: moduleId,
          title: `${fixture.minimumBlueprintNodes[0].titleSubstring} Module`,
          description: `Core module for ${fixture.minimumBlueprintNodes[0].titleSubstring}`,
          type: "module" as const,
          decisionState: "confirmed" as const,
          priority: "must" as const,
          deliveryPhase: "phase-mvp",
          parentId: rootId,
          dependencyIds: [],
          sourceAnswerIds: [],
          visibility: "basic" as const,
          createdAt: NOW,
          updatedAt: NOW,
        },
        {
          id: featureId,
          title: fixture.minimumBlueprintNodes[1].titleSubstring,
          description: `Feature core for ${fixture.minimumBlueprintNodes[1].titleSubstring}`,
          type: "feature" as const,
          decisionState: "confirmed" as const,
          priority: "must" as const,
          deliveryPhase: "phase-mvp",
          parentId: moduleId,
          dependencyIds: [],
          sourceAnswerIds: ["q-first-success"],
          visibility: "basic" as const,
          createdAt: NOW,
          updatedAt: NOW,
        },
      ];

      it("1. Validates fixture structure against aiFixtureSchema", () => {
        const parseResult = aiFixtureSchema.safeParse(fixture);
        expect(parseResult.success).toBe(true);
        expect(fixture.expectedCriticalQuestions.length).toBeGreaterThan(0);
        expect(fixture.forbiddenAssumptions.length).toBeGreaterThan(0);
        expect(fixture.minimumBlueprintNodes.length).toBeGreaterThanOrEqual(2);
      });

      it("2. Validates canonical blueprint nodes and dependencies hierarchy", () => {
        const validation = validateBlueprint(blueprintNodes, [], {
          sourceAnswerIds: ["q-first-success"],
        });
        expect(validation.valid, `Blueprint invalid: ${validation.errors.join("; ")}`).toBe(true);
      });

      it("3. Compiles deterministic Basic and Pro Build Packs preserving all decisions", () => {
        const sampleSession: PlanningSessionRecord = {
          id: "44444444-4444-4444-8444-444444444444",
          projectId: "55555555-5555-4555-8555-555555555555",
          ownerId: "66666666-6666-4666-8666-666666666666",
          status: "ready",
          ideaText: fixture.initialIdea,
          normalizedContext: {
            primaryProblem: fixture.initialIdea,
            targetUser: "Pengguna Utama",
            summary: fixture.initialIdea,
            firstSuccessAction: "Menyelesaikan aksi awal",
          },
          currentBlueprint: {
            nodes: blueprintNodes,
            dependencies: [],
          },
          readiness: {
            overall: 0.95,
            readyForGeneration: true,
            dimensions: [],
            criticalGaps: fixture.expectedCriticalGaps,
            unresolvedCount: fixture.expectedUnresolved.length,
          },
          unresolvedDecisions: fixture.expectedUnresolved.map((u, i) => ({
            id: `unres-${i + 1}`,
            topic: u,
            prompt: `Keputusan belum selesai: ${u}`,
            reason: `Dilewati saat wawancara: ${u}`,
            nodeId: null,
            createdAt: NOW,
          })),
          currentQuestion: null,
          questionBudget: 10,
          questionsAsked: 2,
          fundingSource: "hosted",
          createdAt: NOW,
          updatedAt: NOW,
          completedAt: null,
        };

        const sampleAnswers: AnswerRecord[] = [
          {
            id: "ans-1",
            planningSessionId: sampleSession.id,
            ownerId: sampleSession.ownerId,
            questionId: "q-first-success",
            questionSnapshot: {
              id: "q-first-success",
              topic: "first_success_action",
              prompt: fixture.expectedCriticalQuestions[0] || "Aksi awal?",
              whyItMatters: "Menentukan alur utama",
              answerType: "single_select",
              options: [{ id: "opt-1", label: "Aksi sukses awal", recommended: true }],
              allowSkip: true,
            },
            answer: { selectedOptionIds: ["opt-1"] },
            decisionState: "confirmed",
            createdAt: NOW,
            updatedAt: NOW,
          },
        ];

        const basicPack = compileBuildPack({
          project: {
            id: sampleSession.projectId,
            name: fixture.minimumBlueprintNodes[0].titleSubstring,
            subtype: subtype as any,
            planningDepth: "standard",
            engineeringStyle: "balanced",
            outputLanguage: "id",
          },
          blueprint: sampleSession.currentBlueprint,
          session: sampleSession,
          answers: sampleAnswers,
          packLevel: "basic",
        });

        // Basic schema verification
        const basicParse = basicBuildPackSchema.safeParse(basicPack);
        expect(basicParse.success, `Basic pack parse error: ${JSON.stringify(basicParse.error?.issues)}`).toBe(true);

        const proPack = compileBuildPack({
          project: {
            id: sampleSession.projectId,
            name: fixture.minimumBlueprintNodes[0].titleSubstring,
            subtype: subtype as any,
            planningDepth: "deep",
            engineeringStyle: "rigorous",
            outputLanguage: "id",
          },
          blueprint: sampleSession.currentBlueprint,
          session: sampleSession,
          answers: sampleAnswers,
          packLevel: "pro",
        });

        // Pro schema verification
        const proParse = proBuildPackSchema.safeParse(proPack);
        expect(proParse.success, `Pro pack parse error: ${JSON.stringify(proParse.error?.issues)}`).toBe(true);

        // Traceability verification
        const traceBasic = validateTraceability(basicPack);
        expect(traceBasic.valid, `Traceability Basic errors: ${traceBasic.errors.join("; ")}`).toBe(true);

        const tracePro = validateTraceability(proPack);
        expect(tracePro.valid, `Traceability Pro errors: ${tracePro.errors.join("; ")}`).toBe(true);

        // Verify confirmed and unresolved decisions exist
        expect(basicPack.decisionRegister.length).toBeGreaterThan(0);
        expect(basicPack.unresolved.length).toBe(fixture.expectedUnresolved.length);
      });

      it("4. Renders Markdown and all 3 AI coding agent adapters deterministically", () => {
        const sampleSession: PlanningSessionRecord = {
          id: "44444444-4444-4444-8444-444444444444",
          projectId: "55555555-5555-4555-8555-555555555555",
          ownerId: "66666666-6666-4666-8666-666666666666",
          status: "ready",
          ideaText: fixture.initialIdea,
          normalizedContext: {
            primaryProblem: fixture.initialIdea,
            targetUser: "Pengguna Utama",
            summary: fixture.initialIdea,
            firstSuccessAction: "Menyelesaikan aksi awal",
          },
          currentBlueprint: {
            nodes: blueprintNodes,
            dependencies: [],
          },
          readiness: {
            overall: 0.95,
            readyForGeneration: true,
            dimensions: [],
            criticalGaps: [],
            unresolvedCount: 0,
          },
          unresolvedDecisions: [],
          currentQuestion: null,
          questionBudget: 10,
          questionsAsked: 1,
          fundingSource: "hosted",
          createdAt: NOW,
          updatedAt: NOW,
          completedAt: null,
        };

        const pack = compileBuildPack({
          project: {
            id: sampleSession.projectId,
            name: fixture.minimumBlueprintNodes[0].titleSubstring,
            subtype: subtype as any,
            planningDepth: "standard",
            engineeringStyle: "balanced",
            outputLanguage: "id",
          },
          blueprint: sampleSession.currentBlueprint,
          session: sampleSession,
          answers: [],
          packLevel: "basic",
        });

        // 1. Markdown
        const md1 = renderBuildPackToMarkdown(pack);
        const md2 = renderBuildPackToMarkdown(pack);
        expect(md1).toBe(md2);
        expect(md1).toContain(fixture.minimumBlueprintNodes[0].titleSubstring);

        // 2. Adapters: Codex, Gemini, Claude Code
        const adapterIds: Array<keyof typeof ALL_ADAPTERS> = ["codex", "gemini", "claude"];
        for (const aId of adapterIds) {
          const adapter = getAdapter(aId);
          const rendered1 = adapter.render(pack);
          const rendered2 = adapter.render(pack);
          expect(rendered1).toBe(rendered2);
          expect(rendered1.length).toBeGreaterThan(50);

          const files = adapter.files(pack);
          expect(Object.keys(files).length).toBeGreaterThan(0);
        }

        // 3. ZIP creation & determinism
        const entries = generateZipFileStructure(pack, "gemini");
        expect(entries.length).toBeGreaterThan(5);

        const zip1 = createZipArchive(entries);
        const zip2 = createZipArchive(entries);
        expect(zip1.length).toBe(zip2.length);
        expect(zip1).toEqual(zip2);
      });
    });
  }
});
