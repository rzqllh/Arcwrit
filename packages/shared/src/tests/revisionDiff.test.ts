import { describe, expect, it } from "vitest";
import { computeRevisionDiff } from "../domain/revisionDiff";
import { compileBuildPack } from "../domain/buildPackCompiler";
import { PlanningSessionRecord } from "../schema/planning";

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
        title: "Transaksi Offline POS",
        description: "Mencatat pesanan saat koneksi putus",
        type: "feature",
        decisionState: "confirmed",
        priority: "must",
        deliveryPhase: "MVP",
        parentId: ROOT_NODE_ID,
        dependencyIds: [],
        sourceAnswerIds: ["ans_offline"],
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

describe("computeRevisionDiff Domain Logic", () => {
  it("calculates accurate structural diff between revisions", () => {
    const v1 = compileBuildPack({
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
      answers: [],
      packLevel: "basic",
    });

    const v2 = JSON.parse(JSON.stringify(v1));

    // Add a new node to v2
    v2.blueprint.nodes.push({
      id: "a0000000-0000-4000-8000-000000000099",
      title: "Realtime Analytics Dashboard",
      type: "feature",
      decisionState: "confirmed",
      priority: "should",
      deliveryPhase: "Phase 2",
      parentId: null,
      dependencyIds: [],
      sourceAnswerIds: [],
      visibility: "basic",
      createdAt: NOW,
      updatedAt: NOW,
    });

    // Add a new delivery task
    v2.delivery.tasks.push({
      id: "task-analytics-01",
      title: "Setup WebSocket Dashboard stream",
      phaseId: "phase-1",
      priority: "should",
      estimateComplexity: "M",
      sourceFeatureId: "a0000000-0000-4000-8000-000000000099",
      acceptanceCriteria: ["Emits metric payload every 5s"],
    });

    const diff = computeRevisionDiff(v1, v2);
    expect(diff.addedNodes).toContain("Realtime Analytics Dashboard");
    expect(diff.addedTasks).toContain("Setup WebSocket Dashboard stream");
    expect(diff.changedSections).toContain("Blueprint");
    expect(diff.changedSections).toContain("Delivery");
    expect(diff.summary).toContain("1 node blueprint ditambah");
  });
});
