import { expect, test, type Page } from "@playwright/test";

const NOW = "2026-08-23T00:00:00.000Z";
const USER_ID = "271a583a-92ca-45d7-a1ab-e1bb9cb92065";
const PROJECT_ID = "4deec2d8-e83e-4c6e-974a-1918af52bba7";

const mockBuildPack = {
  meta: {
    schemaVersion: "1.0",
    packLevel: "basic",
    createdAt: NOW,
    updatedAt: NOW,
  },
  brief: {
    problem: "Simple daily check-in habit tracking app.",
    targetUser: "Individual users tracking daily routines.",
    proposedSolution: "Responsive web application with local sync.",
    firstSuccessAction: "Log first habit entry for the day.",
  },
  scope: {
    inScope: ["Daily habit check-in", "Weekly streak dashboard"],
    outOfScope: ["Paid subscriptions", "Social leaderboards"],
  },
  recommendedStack: [
    {
      id: "stack-frontend",
      technology: "React + TypeScript + Vite",
      purpose: "Interactive user interface",
      rationale: "Fast rendering and local state management",
    },
  ],
  blueprint: {
    nodes: [
      {
        id: "a0000000-0000-4000-8000-000000000001",
        title: "Habit Tracker Core",
        type: "product",
        decisionState: "confirmed",
        priority: "must",
        deliveryPhase: "phase-mvp",
        parentId: null,
        dependencyIds: [],
        sourceAnswerIds: [],
        visibility: "basic",
        createdAt: NOW,
        updatedAt: NOW,
      },
    ],
    dependencies: [],
  },
  dataModel: {
    entities: [
      {
        name: "Habit",
        description: "Represents a recurring daily habit",
      },
    ],
    relationships: [],
  },
  delivery: {
    phases: [
      {
        id: "phase-mvp",
        name: "Fase 1: MVP Core",
        description: "Core habit logging features",
      },
    ],
    tasks: [
      {
        id: "task-01",
        title: "Implement Check-in Habit",
        description: "Build check-in interface and persistence",
        phaseId: "phase-mvp",
        sourceRequirementRefs: ["a0000000-0000-4000-8000-000000000001"],
        acceptanceCriteria: [
          {
            id: "ac-1",
            statement: "User can mark habit completed",
          },
        ],
      },
    ],
  },
  projectInstructions: {
    principles: ["Strict TypeScript", "Zero layout shift"],
    scopeBoundaries: ["MVP focus only"],
    verificationCommands: ["pnpm test"],
  },
  decisionRegister: [
    {
      id: "decision-1",
      topic: "scope_boundary",
      state: "confirmed",
      selectedValue: "Single-user mode",
      relatedSelections: [],
    },
  ],
  unresolved: [],
};

async function installSession(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      "sb-test-auth-token",
      JSON.stringify({
        access_token: "test-access-token",
        expires_at: 2000000000,
        expires_in: 3600,
        refresh_token: "test-refresh-token",
        token_type: "bearer",
        user: {
          id: "271a583a-92ca-45d7-a1ab-e1bb9cb92065",
          aud: "authenticated",
          role: "authenticated",
          email: "user@example.com",
          app_metadata: {},
          user_metadata: {},
          created_at: "2026-08-11T08:00:00.000Z",
        },
      }),
    );
  });
}

const mockProject = {
  id: PROJECT_ID,
  ownerId: USER_ID,
  name: "Habit Tracker Pro",
  slug: "habit-tracker-pro",
  subtype: "saas_web",
  status: "ready",
  planningDepth: "standard",
  engineeringStyle: "balanced",
  outputLanguage: "id",
  currentRevisionId: null,
  createdAt: NOW,
  updatedAt: NOW,
  archivedAt: null,
};

test.describe("Phase 3: Build Pack Viewer & Adapters E2E", () => {
  test.beforeEach(async ({ page }) => {
    await installSession(page);

    // Mock project endpoint
    await page.route(`**/api/v1/projects/${PROJECT_ID}`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ project: mockProject }),
      });
    });

    // Mock pack endpoint
    await page.route(`**/api/v1/projects/${PROJECT_ID}/pack`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          pack: mockBuildPack,
          revisionNumber: 1,
          revisionId: "rev-1",
          createdAt: NOW,
        }),
      });
    });

    // Mock exports endpoint
    await page.route(`**/api/v1/projects/${PROJECT_ID}/exports`, async (route) => {
      const request = route.request();
      const body = request.postDataJSON() || {};
      const format = body.format || "markdown";
      const adapter = body.adapter || "gemini";

      if (format === "markdown") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            filename: "habit-tracker-pro-build-pack.md",
            content: "# Build Pack — Habit Tracker Pro\n\n## 1. Problem Statement\nDaily habit tracking...",
            contentType: "text/markdown",
          }),
        });
      } else if (format === "zip") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            filename: "habit-tracker-pro-build-pack.zip",
            contentType: "application/zip",
            files: [
              { path: "README.md", content: "# README" },
              { path: "GEMINI.md", content: "# GEMINI.md" },
              { path: "delivery/tasks.md", content: "# Tasks" },
            ],
            base64: "UEsDBAoAAAAAA...",
          }),
        });
      } else {
        const filename = adapter === "codex" ? "AGENTS.md" : adapter === "claude" ? "CLAUDE.md" : "GEMINI.md";
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            filename,
            content: `# ${filename} — Habit Tracker Pro\n\nSystem instructions for ${adapter}...`,
            contentType: "text/markdown",
          }),
        });
      }
    });
  });

  test("P3-E2E-01: Displays Build Pack details with all tabs and section cards", async ({ page }) => {
    await page.goto(`/app/project/${PROJECT_ID}/pack`);

    // Verify title and badges
    await expect(page.locator("h1")).toContainText("Habit Tracker Pro");
    await expect(page.getByText("Basic Build Pack")).toBeVisible();
    await expect(page.getByText("Rev #1")).toBeVisible();

    // Verify tab 1: Brief
    await expect(page.getByText("Problem Statement")).toBeVisible();
    await expect(page.getByText("Simple daily check-in habit tracking app.")).toBeVisible();

    // Verify tab 2: Decisions
    await page.getByRole("button", { name: /2. Keputusan/i }).click();
    await expect(page.getByText("Decision & Assumption Register")).toBeVisible();

    // Verify tab 3: Tech Stack
    await page.getByRole("button", { name: /3. Tech Stack/i }).click();
    await expect(page.getByText("React + TypeScript + Vite")).toBeVisible();

    // Verify tab 4: Data Model
    await page.getByRole("button", { name: /4. Data Model/i }).click();
    await expect(page.getByRole("heading", { name: "Entities" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Habit", exact: true })).toBeVisible();

    // Verify tab 5: Delivery Tasks
    await page.getByRole("button", { name: /5. Rencana Tugas/i }).click();
    await expect(page.getByText("MVP Core")).toBeVisible();
    await expect(page.getByText("Implement Check-in Habit")).toBeVisible();

    // Verify Pro preview tab
    await page.getByRole("button", { name: /Pro Preview/i }).click();
    await expect(page.getByText("Upgrade ke Rangkai Pro")).toBeVisible();
  });

  test("P3-E2E-02: Export page allows selecting AI adapter targets and previewing output", async ({ page }) => {
    await page.goto(`/app/project/${PROJECT_ID}/export`);

    // Header check
    await expect(page.locator("h1")).toContainText("Ekspor & Adaptor: Habit Tracker Pro");

    // Default target is Gemini CLI
    await expect(page.getByRole("button", { name: /Gemini CLI/i })).toBeVisible();
    await expect(page.locator("pre")).toContainText("# GEMINI.md — Habit Tracker Pro");

    // Switch to Codex
    await page.getByRole("button", { name: /Codex/i }).click();
    await expect(page.locator("pre")).toContainText("# AGENTS.md — Habit Tracker Pro");

    // Switch to Claude Code
    await page.getByRole("button", { name: /Claude Code/i }).click();
    await expect(page.locator("pre")).toContainText("# CLAUDE.md — Habit Tracker Pro");

    // Switch to ZIP Package
    await page.getByRole("button", { name: /ZIP Package/i }).click();
    await expect(page.getByText("Paket ZIP berisi struktur folder")).toBeVisible();
    await expect(page.getByText("delivery/tasks.md")).toBeVisible();
  });
});
