import type {
  BlueprintNode,
  PlanningSessionDetailResponse,
  Project,
} from "@rangkai/shared";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ProjectApi } from "../lib/api";
import type { PlanningSessionApi } from "../lib/planning-api";
import { BuilderPage } from "./builder-page";

describe("BuilderPage Component Integration", () => {
  const NOW = "2026-08-23T00:00:00.000Z";
  const PROJECT_ID = "4deec2d8-e83e-4c6e-974a-1918af52bba7";
  const SESSION_ID = "b0000000-0000-0000-0000-000000000001";

  const rootNode: BlueprintNode = {
    id: "a0000000-0000-0000-0000-000000000001",
    title: "Kasir Kedai Core",
    description: "Main POS application",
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
  };

  const sampleProject: Project = {
    id: PROJECT_ID,
    ownerId: "271a583a-92ca-45d7-a1ab-e1bb9cb92065",
    name: "Kasir Kedai",
    slug: "kasir-kedai",
    subtype: "ecommerce_pos",
    status: "planning",
    planningDepth: "standard",
    engineeringStyle: "balanced",
    outputLanguage: "id",
    currentRevisionId: null,
    createdAt: NOW,
    updatedAt: NOW,
    archivedAt: null,
  };

  const sampleSession: PlanningSessionDetailResponse = {
    session: {
      id: SESSION_ID,
      projectId: PROJECT_ID,
      ownerId: "271a583a-92ca-45d7-a1ab-e1bb9cb92065",
      status: "active",
      ideaText: "POS kedai kopi",
      normalizedContext: {},
      questionBudget: 10,
      questionsAsked: 0,
      fundingSource: "hosted",
      currentQuestion: {
        id: "q-payment-type",
        topic: "scope_boundary",
        prompt: "Metode pembayaran apa yang didukung kasir?",
        whyItMatters: "Menentukan integrasi hardware POS dan gateway.",
        answerType: "single_select",
        options: [
          {
            id: "opt-cash-qris",
            label: "Tunai & QRIS Statis",
            recommended: true,
            whyRecommended: "Paling cepat diimplementasikan untuk warung/kedai",
          },
        ],
        allowSkip: true,
      },
      currentBlueprint: {
        nodes: [rootNode],
        dependencies: [],
      },
      readiness: {
        overall: 0.45,
        readyForGeneration: false,
        dimensions: [
          {
            dimension: "scope_boundary",
            score: 0.4,
            resolved: false,
            notes: "Metode bayar belum final",
          },
        ],
        criticalGaps: ["scope_boundary"],
        unresolvedCount: 0,
      },
      unresolvedDecisions: [],
      createdAt: NOW,
      updatedAt: NOW,
      completedAt: null,
    },
    answersHistory: [],
  };

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders initial prompt to start adaptive planning if no session exists", async () => {
    const mockProjectApi: Partial<ProjectApi> = {
      get: vi.fn().mockResolvedValue(sampleProject),
    };

    render(
      <BuilderPage
        projectId={PROJECT_ID}
        api={mockProjectApi as ProjectApi}
      />,
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Kasir Kedai" }),
      ).toBeDefined();
    });

    expect(screen.getByText("Mulai Perencanaan Adaptif")).toBeDefined();
    expect(screen.getByRole("button", { name: /mulai planning/i })).toBeDefined();
  });

  it("starts planning session and displays question workspace + blueprint", async () => {
    const mockProjectApi: Partial<ProjectApi> = {
      get: vi.fn().mockResolvedValue(sampleProject),
    };

    const mockPlanningApi: Partial<PlanningSessionApi> = {
      createPlanningSession: vi.fn().mockResolvedValue(sampleSession),
    };

    render(
      <BuilderPage
        projectId={PROJECT_ID}
        api={mockProjectApi as ProjectApi}
        planningApi={mockPlanningApi as PlanningSessionApi}
      />,
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Kasir Kedai" }),
      ).toBeDefined();
    });

    fireEvent.click(screen.getByRole("button", { name: /mulai planning/i }));

    await waitFor(() => {
      expect(mockPlanningApi.createPlanningSession).toHaveBeenCalledWith(
        PROJECT_ID,
        "Kasir Kedai",
      );
    });

    await waitFor(() => {
      expect(screen.getByText("Metode pembayaran apa yang didukung kasir?")).toBeDefined();
      expect(screen.getByText("Readiness Score: 45%")).toBeDefined();
    });
  });

  it("submits answer and updates session state with new blueprint", async () => {
    localStorage.setItem(`rangkai_active_session_${PROJECT_ID}`, SESSION_ID);

    const updatedSession: PlanningSessionDetailResponse = {
      session: {
        ...sampleSession.session,
        currentQuestion: null,
        readiness: {
          overall: 0.9,
          readyForGeneration: true,
          dimensions: [
            {
              dimension: "scope_boundary",
              score: 1.0,
              resolved: true,
              notes: "Selesai",
            },
          ],
          criticalGaps: [],
          unresolvedCount: 0,
        },
      },
      answersHistory: [],
    };

    const mockProjectApi: Partial<ProjectApi> = {
      get: vi.fn().mockResolvedValue(sampleProject),
    };

    const mockPlanningApi: Partial<PlanningSessionApi> = {
      getPlanningSession: vi.fn().mockResolvedValue(sampleSession),
      submitAnswer: vi.fn().mockResolvedValue(updatedSession),
    };

    render(
      <BuilderPage
        projectId={PROJECT_ID}
        api={mockProjectApi as ProjectApi}
        planningApi={mockPlanningApi as PlanningSessionApi}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("Metode pembayaran apa yang didukung kasir?")).toBeDefined();
    });

    // Select option
    fireEvent.click(screen.getByText("Tunai & QRIS Statis"));
    // Submit answer
    fireEvent.click(screen.getByRole("button", { name: /simpan & lanjutkan/i }));

    await waitFor(() => {
      expect(mockPlanningApi.submitAnswer).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(screen.getByText("Sesi Perencanaan Selesai")).toBeDefined();
      expect(screen.getByText("Readiness Score: 90%")).toBeDefined();
      expect(screen.getAllByText("Siap Generate").length).toBeGreaterThan(0);
    });
  });

  it("switches to tree outline and opens node inspector to confirm assumption", async () => {
    const assumedNode: BlueprintNode = {
      ...rootNode,
      id: "a0000000-0000-0000-0000-000000000002",
      title: "Manajemen Menu Kedai",
      decisionState: "assumed",
    };

    const sessionWithAssumed: PlanningSessionDetailResponse = {
      session: {
        ...sampleSession.session,
        currentBlueprint: {
          nodes: [assumedNode],
          dependencies: [],
        },
      },
      answersHistory: [],
    };

    localStorage.setItem(`rangkai_active_session_${PROJECT_ID}`, SESSION_ID);

    const mockProjectApi: Partial<ProjectApi> = {
      get: vi.fn().mockResolvedValue(sampleProject),
    };

    const mockPlanningApi: Partial<PlanningSessionApi> = {
      getPlanningSession: vi.fn().mockResolvedValue(sessionWithAssumed),
      applyBlueprintPatch: vi.fn().mockResolvedValue({
        blueprint: {
          nodes: [{ ...assumedNode, decisionState: "confirmed" }],
          dependencies: [],
        },
      }),
    };

    render(
      <BuilderPage
        projectId={PROJECT_ID}
        api={mockProjectApi as ProjectApi}
        planningApi={mockPlanningApi as PlanningSessionApi}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("Metode pembayaran apa yang didukung kasir?")).toBeDefined();
    });

    // Switch to outline view
    fireEvent.click(screen.getByRole("button", { name: /outline pohon/i }));

    await waitFor(() => {
      expect(screen.getByText("Manajemen Menu Kedai")).toBeDefined();
    });

    // Click node in tree outline to open inspector
    fireEvent.click(screen.getByText("Manajemen Menu Kedai"));

    await waitFor(() => {
      expect(screen.getByText("Detail Node")).toBeDefined();
      expect(screen.getByRole("button", { name: /konfirmasi asumsi ai/i })).toBeDefined();
    });

    // Click confirm assumption
    fireEvent.click(screen.getByRole("button", { name: /konfirmasi asumsi ai/i }));

    await waitFor(() => {
      expect(mockPlanningApi.applyBlueprintPatch).toHaveBeenCalledWith(
        PROJECT_ID,
        SESSION_ID,
        [
          expect.objectContaining({
            op: "updateNode",
            nodeId: "a0000000-0000-0000-0000-000000000002",
            changes: expect.objectContaining({ decisionState: "confirmed" }),
          }),
        ],
      );
    });
  });

  it("triggers review session and displays summary dialog", async () => {
    localStorage.setItem(`rangkai_active_session_${PROJECT_ID}`, SESSION_ID);

    const mockProjectApi: Partial<ProjectApi> = {
      get: vi.fn().mockResolvedValue(sampleProject),
    };

    const mockPlanningApi: Partial<PlanningSessionApi> = {
      getPlanningSession: vi.fn().mockResolvedValue(sampleSession),
      reviewPlanningSession: vi.fn().mockResolvedValue({
        readiness: sampleSession.session.readiness,
        unresolved: [
          {
            id: "unres-1",
            topic: "hardware",
            prompt: "Pilihan merk printer thermal kasir",
            reason: "Perlu konfirmasi lapangan",
            createdAt: NOW,
          },
        ],
        summary: "Arsitektur POS kedai kopi siap dibangun dengan MVP offline-first.",
      }),
    };

    render(
      <BuilderPage
        projectId={PROJECT_ID}
        api={mockProjectApi as ProjectApi}
        planningApi={mockPlanningApi as PlanningSessionApi}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("Metode pembayaran apa yang didukung kasir?")).toBeDefined();
    });

    // Click review button in readiness summary
    fireEvent.click(screen.getByRole("button", { name: /ringkasan review & kesiapan/i }));

    await waitFor(() => {
      expect(mockPlanningApi.reviewPlanningSession).toHaveBeenCalledWith(SESSION_ID);
    });

    await waitFor(() => {
      expect(screen.getByText("Review Kesiapan Build Pack")).toBeDefined();
      expect(screen.getByText(/Arsitektur POS kedai kopi siap dibangun/i)).toBeDefined();
      expect(screen.getByText("Pilihan merk printer thermal kasir")).toBeDefined();
    });

    // Close review modal
    fireEvent.click(screen.getByRole("button", { name: /tutup & lanjutkan edit/i }));

    await waitFor(() => {
      expect(screen.queryByText("Review Kesiapan Build Pack")).toBeNull();
    });
  });
});
