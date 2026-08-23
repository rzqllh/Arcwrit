import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import basicPackFixture from "@rangkai/shared/src/tests/fixtures/build-packs/basic.habit-tracker.pack.json";
import { basicBuildPackSchema, Project } from "@rangkai/shared";
import { ProjectApi } from "../lib/api";
import { PackPage } from "./pack-page";
import { ExportPage } from "./export-page";

const parsedBasicPack = basicBuildPackSchema.parse(basicPackFixture);
const PROJECT_ID = "4deec2d8-e83e-4c6e-974a-1918af52bba7";
const NOW = "2026-08-23T00:00:00.000Z";

const mockProject: Project = {
  id: PROJECT_ID,
  ownerId: "271a583a-92ca-45d7-a1ab-e1bb9cb92065",
  name: "Habit Tracker App",
  slug: "habit-tracker-app",
  subtype: "saas_web",
  status: "ready",
  planningDepth: "standard",
  engineeringStyle: "balanced",
  outputLanguage: "id",
  currentRevisionId: "rev-1",
  createdAt: NOW,
  updatedAt: NOW,
  archivedAt: null,
};

describe("PackPage and ExportPage Integration", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders PackPage with tabs and Build Pack details", async () => {
    const mockApi: ProjectApi = {
      list: vi.fn(),
      create: vi.fn(),
      get: vi.fn().mockResolvedValue(mockProject),
      update: vi.fn(),
      archive: vi.fn(),
      restore: vi.fn(),
      getPack: vi.fn().mockResolvedValue({
        pack: parsedBasicPack,
        revisionNumber: 1,
        revisionId: "rev-1",
        createdAt: NOW,
      }),
      exportPack: vi.fn(),
    };

    render(<PackPage projectId={PROJECT_ID} api={mockApi} />);

    await waitFor(() => {
      expect(screen.getByText("Habit Tracker App")).toBeDefined();
      expect(screen.getByText("Basic Build Pack")).toBeDefined();
      expect(screen.getByText("Rev #1")).toBeDefined();
    });

    // Default tab: Brief
    expect(screen.getByText("Problem Statement")).toBeDefined();
    expect(screen.getByText(parsedBasicPack.brief.problem)).toBeDefined();

    // Switch to Decisions tab
    fireEvent.click(screen.getByText(/2. Keputusan/i));
    expect(screen.getByText("Decision & Assumption Register")).toBeDefined();

    // Switch to Tech Stack tab
    fireEvent.click(screen.getByText(/3. Tech Stack/i));
    expect(screen.getByText(parsedBasicPack.recommendedStack[0].technology)).toBeDefined();

    // Switch to Delivery Tasks tab
    fireEvent.click(screen.getByText(/5. Rencana Tugas/i));
    expect(screen.getByText(parsedBasicPack.delivery.tasks[0].title)).toBeDefined();
  });

  it("renders ExportPage with adapter selection and markdown preview", async () => {
    const mockApi: ProjectApi = {
      list: vi.fn(),
      create: vi.fn(),
      get: vi.fn().mockResolvedValue(mockProject),
      update: vi.fn(),
      archive: vi.fn(),
      restore: vi.fn(),
      getPack: vi.fn(),
      exportPack: vi.fn().mockResolvedValue({
        filename: "GEMINI.md",
        content: "# GEMINI.md — Habit Tracker",
        contentType: "text/markdown",
      }),
    };

    render(<ExportPage projectId={PROJECT_ID} api={mockApi} />);

    await waitFor(() => {
      expect(screen.getByText(/Ekspor & Adaptor: Habit Tracker App/i)).toBeDefined();
      expect(screen.getByText("Gemini CLI")).toBeDefined();
      expect(screen.getByText("Codex")).toBeDefined();
      expect(screen.getByText("Claude Code")).toBeDefined();
      expect(screen.getByText("ZIP Package")).toBeDefined();
    });

    await waitFor(() => {
      expect(screen.getByText("# GEMINI.md — Habit Tracker")).toBeDefined();
    });

    // Switch target to Codex
    mockApi.exportPack = vi.fn().mockResolvedValue({
      filename: "AGENTS.md",
      content: "# AGENTS.md — Codex Content",
      contentType: "text/markdown",
    });

    fireEvent.click(screen.getByText("Codex"));

    await waitFor(() => {
      expect(screen.getByText("# AGENTS.md — Codex Content")).toBeDefined();
    });
  });
});
