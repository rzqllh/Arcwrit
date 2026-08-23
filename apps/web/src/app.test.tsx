import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import type { Project } from "@rangkai/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AppRouter, type RouterAuthState } from "./app";
import type { ProjectApi } from "./lib/api";
import { readPendingIdea, savePendingIdea } from "./lib/pending-idea";
import { DashboardPage } from "./pages/dashboard-page";
import { NewProjectPage } from "./pages/new-project-page";

const NOW = "2026-08-11T08:00:00.000Z";

function project(overrides: Partial<Project> = {}): Project {
  return {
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
    createdAt: NOW,
    updatedAt: NOW,
    archivedAt: null,
    ...overrides,
  };
}

function api(overrides: Partial<ProjectApi> = {}): ProjectApi {
  return {
    list: vi.fn().mockResolvedValue({
      projects: [],
      activeCount: 0,
      activeLimit: 3,
    }),
    create: vi.fn(),
    get: vi.fn(),
    update: vi.fn(),
    archive: vi.fn(),
    restore: vi.fn(),
    getPack: vi.fn(),
    exportPack: vi.fn(),
    listRevisions: vi.fn().mockResolvedValue({ isPro: false, revisions: [] }),
    getRevisionDiff: vi.fn(),
    restoreRevision: vi.fn(),
    requestImpactProposal: vi.fn(),
    applyImpactProposal: vi.fn(),
    ...overrides,
  };
}

const signedOut: RouterAuthState = {
  error: null,
  loading: false,
  session: null,
  signOut: vi.fn(),
  user: null,
};

describe("Phase 1 application", () => {
  beforeEach(() => {
    sessionStorage.clear();
    window.history.replaceState({}, "", "/");
  });
  afterEach(cleanup);

  it("guards app routes and keeps the intended return path", async () => {
    window.history.replaceState({}, "", "/app/new");

    render(<AppRouter auth={signedOut} />);

    await waitFor(() => expect(window.location.pathname).toBe("/login"));
    expect(new URLSearchParams(window.location.search).get("returnTo")).toBe(
      "/app/new",
    );
  });

  it("renders a useful empty dashboard after loading", async () => {
    const screen = render(<DashboardPage api={api()} />);

    expect(screen.getByText("Memuat project...")).toBeTruthy();
    await waitFor(() => expect(screen.getByText("Belum ada project.")).toBeTruthy());
    expect(screen.getByRole("link", { name: "Buat project pertama" })).toBeTruthy();
  });

  it("shows capacity and frees a slot by archiving", async () => {
    const projects = [
      project(),
      project({ id: "00000000-0000-4000-8000-000000000001", name: "CRM" }),
      project({ id: "00000000-0000-4000-8000-000000000002", name: "Portal" }),
    ];
    const archive = vi.fn().mockResolvedValue(
      project({ status: "archived", archivedAt: NOW }),
    );
    const screen = render(
      <DashboardPage
        api={api({
          list: vi.fn().mockResolvedValue({
            projects,
            activeCount: 3,
            activeLimit: 3,
          }),
          archive,
        })}
      />,
    );

    await waitFor(() => expect(screen.getByText("3 dari 3 aktif")).toBeTruthy());
    expect(screen.getByText("Arsipkan satu project untuk membuat yang baru.")).toBeTruthy();

    fireEvent.click(screen.getAllByRole("button", { name: /Arsipkan/ })[0]);
    await waitFor(() => expect(archive).toHaveBeenCalledOnce());
    expect(screen.getByText("2 dari 3 aktif")).toBeTruthy();
  });

  it("restores the landing idea, creates metadata, then clears the handoff", async () => {
    savePendingIdea("POS sederhana untuk warung");
    const create = vi.fn().mockResolvedValue(project());
    const screen = render(<NewProjectPage api={api({ create })} />);

    expect((screen.getByLabelText("Ide awal") as HTMLTextAreaElement).value).toBe(
      "POS sederhana untuk warung",
    );
    fireEvent.change(screen.getByLabelText("Nama project"), {
      target: { value: "Kasir Kedai" },
    });
    fireEvent.change(screen.getByLabelText("Tipe project"), {
      target: { value: "ecommerce_pos" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Buat project" }));

    await waitFor(() => expect(create).toHaveBeenCalledOnce());
    expect(create.mock.calls[0][0]).toMatchObject({
      name: "Kasir Kedai",
      subtype: "ecommerce_pos",
    });
    expect(readPendingIdea()).toBeNull();
    expect(window.location.pathname).toContain("/app/project/");
  });
});
