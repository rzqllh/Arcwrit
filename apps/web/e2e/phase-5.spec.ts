import { expect, test, type Page } from "@playwright/test";

const USER_ID = "271a583a-92ca-45d7-a1ab-e1bb9cb92065";
const PROJECT_ID = "4deec2d8-e83e-4c6e-974a-1918af52bba7";
const NOW = "2026-08-23T00:00:00.000Z";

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
        id: "b0000000-0000-4000-8000-000000000001",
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
        sourceRequirementRefs: ["b0000000-0000-4000-8000-000000000001"],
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

test.describe("Phase 5: Pro Subscriptions, Billing & Version History E2E", () => {
  let billingStatus = {
    userId: USER_ID,
    plan: "basic",
    activeEntitlement: null,
    isPro: false,
    daysRemaining: 0,
    payments: [] as Array<Record<string, unknown>>,
  };

  test.beforeEach(async ({ page }) => {
    billingStatus = {
      userId: USER_ID,
      plan: "basic",
      activeEntitlement: null,
      isPro: false,
      daysRemaining: 0,
      payments: [],
    };

    await installSession(page);

    // Mock billing status endpoint
    await page.route("**/api/v1/billing/status", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ summary: billingStatus }),
      });
    });

    // Mock billing checkout endpoint
    await page.route("**/api/v1/billing/checkout", async (route) => {
      const body = JSON.parse(route.request().postData() || "{}");
      const amountIdr = body.productId === "pro_90" ? 399000 : 149000;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          orderId: "ORDER-TEST-E2E-12345",
          amountIdr,
          token: "mock-snap-token-e2e",
          redirectUrl: "https://app.sandbox.midtrans.com/snap/v2/vtweb/mock-snap-token-e2e",
        }),
      });
    });

    // Mock project endpoint
    await page.route(`**/api/v1/projects/${PROJECT_ID}`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          project: {
            id: PROJECT_ID,
            ownerId: USER_ID,
            name: "Habit Tracker App",
            slug: "habit-tracker-app",
            subtype: "saas_web",
            status: "ready",
            planningDepth: "standard",
            engineeringStyle: "balanced",
            outputLanguage: "id",
            currentRevisionId: "c0000000-0000-4000-8000-000000000002",
            createdAt: NOW,
            updatedAt: NOW,
            archivedAt: null,
          },
        }),
      });
    });

    // Mock pack endpoint
    await page.route(`**/api/v1/projects/${PROJECT_ID}/pack`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          pack: mockBuildPack,
          revisionNumber: 2,
          revisionId: "c0000000-0000-4000-8000-000000000002",
          createdAt: NOW,
        }),
      });
    });

    // Mock revisions list
    await page.route(`**/api/v1/projects/${PROJECT_ID}/revisions`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          isPro: true,
          revisions: [
            {
              id: "c0000000-0000-4000-8000-000000000002",
              revisionNumber: 2,
              source: "restore",
              changeSummary: {},
              parentRevisionId: "c0000000-0000-4000-8000-000000000001",
              createdAt: NOW,
            },
            {
              id: "c0000000-0000-4000-8000-000000000001",
              revisionNumber: 1,
              source: "generation",
              changeSummary: {},
              parentRevisionId: null,
              createdAt: "2026-08-20T00:00:00.000Z",
            },
          ],
        }),
      });
    });

    // Mock revision diff
    await page.route(`**/api/v1/projects/${PROJECT_ID}/revisions/*/diff`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          diff: {
            summary: "Perubahan: 2 node blueprint ditambah, 1 tugas delivery disesuaikan.",
            changedSections: ["Blueprint", "Delivery"],
            addedNodes: ["Cloud Sync Module", "Push Notifications Feature"],
            removedNodes: [],
            addedTasks: ["Setup Web Push Subscription Worker"],
            removedTasks: [],
            addedEntities: ["PushSubscription"],
            removedEntities: [],
          },
        }),
      });
    });
  });

  test("user can navigate to /app/billing and trigger Midtrans checkout", async ({ page }) => {
    await page.goto("/app/billing");

    await expect(page.getByRole("heading", { name: "Paket & Langganan Rangkai Pro" })).toBeVisible();
    await expect(page.getByText("Rangkai Basic (Gratis)")).toBeVisible();
    await expect(page.getByText("Rangkai Pro — 30 Hari")).toBeVisible();
    await expect(page.getByText("Rangkai Pro — 90 Hari")).toBeVisible();

    // Trigger 30-day checkout
    await page.getByRole("button", { name: "Pilih Pro 30 Hari" }).click();

    // Verify checkout result panel
    await expect(page.getByText("✓ Tagihan Checkout Dibuat")).toBeVisible();
    await expect(page.getByText("ORDER-TEST-E2E-12345")).toBeVisible();
    await expect(page.getByRole("link", { name: "Buka Pembayaran Midtrans →" })).toBeVisible();
  });

  test("user can view Version History timeline and architectural diff on /app/project/:id/pack", async ({ page }) => {
    await page.goto(`/app/project/${PROJECT_ID}/pack`);

    await expect(page.getByRole("heading", { name: "Habit Tracker App" })).toBeVisible();

    // Switch to Revisions tab
    await page.getByRole("button", { name: /6\. Riwayat Versi/i }).click();

    await expect(page.getByText("Daftar Revisi (2)")).toBeVisible();
    await expect(page.getByText("Revisi #2")).toBeVisible();
    await expect(page.getByText("Revisi #1")).toBeVisible();

    // Click "Lihat Diff" on revision 1
    const diffButtons = page.getByRole("button", { name: "Lihat Diff" });
    await diffButtons.nth(1).click();

    // Verify diff output
    await expect(page.getByText("Perubahan: 2 node blueprint ditambah, 1 tugas delivery disesuaikan.")).toBeVisible();
    await expect(page.getByText("Cloud Sync Module")).toBeVisible();
    await expect(page.getByText("Push Notifications Feature")).toBeVisible();
    await expect(page.getByText("Setup Web Push Subscription Worker")).toBeVisible();
  });
});
