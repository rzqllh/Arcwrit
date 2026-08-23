import { describe, expect, it } from "vitest";
import { compileBuildPack } from "../domain/buildPackCompiler";
import {
  basicBuildPackSchema,
  ProBuildPack,
  proBuildPackSchema,
} from "../schema/buildPack";
import { validateTraceability } from "../schema/traceabilityValidation";
import { AnswerRecord, PlanningSessionRecord } from "../schema/planning";

const NOW = "2026-08-23T10:00:00.000Z";
const PROJECT_ID = "11111111-1111-4111-8111-111111111111";
const SESSION_ID = "22222222-2222-4222-8222-222222222222";
const ROOT_NODE_ID = "33333333-3333-4333-8333-333333333333";
const FEATURE_NODE_ID = "44444444-4444-4444-8444-444444444444";

const sampleSession: PlanningSessionRecord = {
  id: SESSION_ID,
  projectId: PROJECT_ID,
  ownerId: "55555555-5555-4555-8555-555555555555",
  status: "ready",
  ideaText: "Aplikasi POS Kasir Kedai Kopi Offline-First",
  normalizedContext: {
    primaryProblem: "Pencatatan kasir lambat saat jaringan offline",
    targetUser: "Barista dan Kasir Kedai Kopi",
    summary: "Sistem POS cepat dengan antrian offline",
    firstSuccessAction: "Mencatat transaksi penjualan dan mencetak struk",
  },
  currentBlueprint: {
    nodes: [
      {
        id: ROOT_NODE_ID,
        title: "Kasir Kedai Core",
        description: "Aplikasi POS kasir kedai kopi",
        type: "product",
        decisionState: "confirmed",
        priority: "must",
        deliveryPhase: "MVP",
        parentId: null,
        dependencyIds: [],
        sourceAnswerIds: [],
        visibility: "basic",
        createdAt: NOW,
        updatedAt: NOW,
      },
      {
        id: FEATURE_NODE_ID,
        title: "Transaksi Kasir & QRIS",
        description: "Pencatatan order dan pembayaran",
        type: "feature",
        decisionState: "confirmed",
        priority: "must",
        deliveryPhase: "MVP",
        parentId: ROOT_NODE_ID,
        dependencyIds: [],
        sourceAnswerIds: ["q-payment"],
        visibility: "basic",
        createdAt: NOW,
        updatedAt: NOW,
      },
    ],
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
  questionsAsked: 2,
  fundingSource: "hosted",
  createdAt: NOW,
  updatedAt: NOW,
  completedAt: null,
};

const sampleAnswers: AnswerRecord[] = [
  {
    id: "ans-1",
    planningSessionId: SESSION_ID,
    ownerId: sampleSession.ownerId,
    questionId: "q-payment",
    questionSnapshot: {
      id: "q-payment",
      topic: "scope_boundary",
      prompt: "Metode pembayaran apa yang didukung kasir?",
      whyItMatters: "Menentukan integrasi hardware dan QRIS",
      answerType: "single_select",
      options: [{ id: "opt-qris", label: "Tunai & QRIS", recommended: true }],
      allowSkip: true,
    },
    answer: { selectedOptionIds: ["opt-qris"] },
    decisionState: "confirmed",
    createdAt: NOW,
    updatedAt: NOW,
  },
];

describe("BuildPackCompiler", () => {
  it("compiles a valid Basic Build Pack passing Zod schema & traceability", () => {
    const basicPack = compileBuildPack({
      project: {
        id: PROJECT_ID,
        name: "Kasir Kedai",
        subtype: "ecommerce_pos",
        planningDepth: "standard",
        engineeringStyle: "balanced",
        outputLanguage: "id",
      },
      blueprint: sampleSession.currentBlueprint,
      session: sampleSession,
      answers: sampleAnswers,
      packLevel: "basic",
    });

    expect(basicPack.meta.packLevel).toBe("basic");
    expect(basicBuildPackSchema.safeParse(basicPack).success).toBe(true);

    const traceResult = validateTraceability(basicPack);
    expect(traceResult.valid).toBe(true);
    expect(traceResult.errors).toHaveLength(0);

    expect(basicPack.delivery.tasks.length).toBeGreaterThan(0);
    expect(basicPack.delivery.tasks[0].sourceRequirementRefs).toContain(FEATURE_NODE_ID);
    expect(basicPack.decisionRegister.length).toBeGreaterThan(0);
    expect(basicPack.decisionRegister[0].state).toBe("confirmed");
  });

  it("compiles a valid Pro Build Pack with deep sections when requested", () => {
    const proPack = compileBuildPack({
      project: {
        id: PROJECT_ID,
        name: "Kasir Kedai",
        subtype: "ecommerce_pos",
        planningDepth: "standard",
        engineeringStyle: "rigorous",
        outputLanguage: "id",
      },
      blueprint: sampleSession.currentBlueprint,
      session: sampleSession,
      answers: sampleAnswers,
      packLevel: "pro",
    }) as ProBuildPack;

    expect(proPack.meta.packLevel).toBe("pro");
    expect(proBuildPackSchema.safeParse(proPack).success).toBe(true);

    const traceResult = validateTraceability(proPack);
    expect(traceResult.valid).toBe(true);
    expect(traceResult.errors).toHaveLength(0);

    expect(proPack.brief.deepPrd).toBeDefined();
    expect(proPack.architectureDecisions.length).toBeGreaterThan(0);
  });

  it("carries assumed and unresolved decisions with exact states", () => {
    const mixedAnswers: AnswerRecord[] = [
      {
        ...sampleAnswers[0],
        id: "ans-assumed",
        questionId: "q-sync",
        decisionState: "assumed",
        answer: { customText: "Auto Sync IndexedDB" },
      },
      {
        ...sampleAnswers[0],
        id: "ans-unresolved",
        questionId: "q-printer",
        decisionState: "unresolved",
        answer: { customText: "Dilewati" },
      },
    ];

    const pack = compileBuildPack({
      project: {
        id: PROJECT_ID,
        name: "Kasir Kedai",
        subtype: "ecommerce_pos",
      },
      blueprint: sampleSession.currentBlueprint,
      session: sampleSession,
      answers: mixedAnswers,
      packLevel: "basic",
    });

    const assumed = pack.decisionRegister.find((d) => d.state === "assumed");
    const unresolved = pack.decisionRegister.find((d) => d.state === "unresolved");

    expect(assumed).toBeDefined();
    expect(unresolved).toBeDefined();
    expect(pack.unresolved.length).toBeGreaterThan(0);
  });
});
