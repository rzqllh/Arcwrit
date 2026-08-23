import { expect, test, type Page } from "@playwright/test";

const NOW = "2026-08-23T00:00:00.000Z";
const USER_ID = "271a583a-92ca-45d7-a1ab-e1bb9cb92065";
const PROJECT_ID = "4deec2d8-e83e-4c6e-974a-1918af52bba7";
const SESSION_ID = "b0000000-0000-0000-0000-000000000001";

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

const baseProject = {
  id: PROJECT_ID,
  ownerId: USER_ID,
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

const initialSession = {
  id: SESSION_ID,
  projectId: PROJECT_ID,
  ownerId: USER_ID,
  status: "active",
  initialIdea: "POS kedai kopi",
  currentQuestion: {
    id: "q-auth",
    topic: "scope_boundary",
    prompt: "Metode autentikasi kasir apa yang digunakan?",
    whyItMatters: "Menentukan session dan otorisasi transaksi kasir.",
    answerType: "single_select",
    options: [
      {
        id: "opt-pin",
        label: "PIN 4-Digit per Kasir",
        whyRecommended: "Cepat untuk pergantian shift kasir fisik.",
        recommended: true,
      },
      {
        id: "opt-oauth",
        label: "Email & OAuth Google",
        recommended: false,
      },
    ],
    allowSkip: true,
  },
  currentBlueprint: {
    nodes: [
      {
        id: "a0000000-0000-0000-0000-000000000001",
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
    ],
    dependencies: [],
  },
  readiness: {
    overall: 0.35,
    readyForGeneration: false,
    dimensions: [
      {
        dimension: "scope_boundary",
        score: 0.3,
        resolved: false,
        notes: "Autentikasi belum dipilih",
      },
    ],
    criticalGaps: ["scope_boundary"],
    unresolvedCount: 0,
  },
  unresolvedDecisions: [],
  version: 1,
  createdAt: NOW,
  updatedAt: NOW,
};

const step2Session = {
  ...initialSession,
  currentQuestion: {
    id: "q-offline",
    topic: "technical_stack",
    prompt: "Apakah kasir harus tetap beroperasi saat internet terputus?",
    whyItMatters: "Menentukan kebutuhan IndexedDB / SQLite offline queue.",
    answerType: "single_select",
    options: [
      {
        id: "opt-offline-first",
        label: "Ya, wajib offline-first dengan sinkronisasi otomatis",
        whyRecommended: "Mencegah antrian terhenti saat jaringan down.",
        recommended: true,
      },
    ],
    allowSkip: false,
  },
  currentBlueprint: {
    nodes: [
      initialSession.currentBlueprint.nodes[0],
      {
        id: "a0000000-0000-0000-0000-000000000002",
        title: "Modul Kasir & Shift",
        description: "Manajemen kasir dan PIN shift",
        type: "module",
        decisionState: "confirmed",
        priority: "must",
        deliveryPhase: "MVP",
        parentId: initialSession.currentBlueprint.nodes[0].id,
        dependencyIds: [],
        sourceAnswerIds: ["q-auth"],
        visibility: "basic",
        createdAt: NOW,
        updatedAt: NOW,
      },
    ],
    dependencies: [],
  },
  readiness: {
    overall: 0.7,
    readyForGeneration: false,
    dimensions: [
      {
        dimension: "scope_boundary",
        score: 0.9,
        resolved: true,
        notes: "Autentikasi PIN dikonfirmasi",
      },
      {
        dimension: "technical_stack",
        score: 0.5,
        resolved: false,
        notes: "Offline mode pending",
      },
    ],
    criticalGaps: ["technical_stack"],
    unresolvedCount: 0,
  },
  version: 2,
};

const finalSession = {
  ...step2Session,
  currentQuestion: null,
  readiness: {
    overall: 0.95,
    readyForGeneration: true,
    dimensions: [
      {
        dimension: "scope_boundary",
        score: 1.0,
        resolved: true,
        notes: "Selesai",
      },
      {
        dimension: "technical_stack",
        score: 0.9,
        resolved: true,
        notes: "Offline queue disepakati",
      },
    ],
    criticalGaps: [],
    unresolvedCount: 0,
  },
  version: 3,
};

test.describe("Adaptive Builder E2E Flow (Phase 2)", () => {
  test("runs end-to-end adaptive planning: start, answer, blueprint update, and reach ready state", async ({
    page,
  }) => {
    await installSession(page);

    // Mock API routes
    await page.route(`**/api/v1/projects/${PROJECT_ID}`, async (route) => {
      await route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({ project: baseProject }),
      });
    });

    await page.route(
      `**/api/v1/projects/${PROJECT_ID}/planning-sessions`,
      async (route) => {
        await route.fulfill({
          contentType: "application/json",
          body: JSON.stringify({ session: initialSession, answersHistory: [] }),
        });
      },
    );

    let answerCount = 0;
    await page.route(
      `**/api/v1/planning-sessions/${SESSION_ID}/answers`,
      async (route) => {
        answerCount++;
        if (answerCount === 1) {
          await route.fulfill({
            contentType: "application/json",
            body: JSON.stringify({ session: step2Session, answersHistory: [] }),
          });
        } else {
          await route.fulfill({
            contentType: "application/json",
            body: JSON.stringify({ session: finalSession, answersHistory: [] }),
          });
        }
      },
    );

    await page.route(
      `**/api/v1/planning-sessions/${SESSION_ID}/review`,
      async (route) => {
        await route.fulfill({
          contentType: "application/json",
          body: JSON.stringify({
            readiness: finalSession.readiness,
            unresolved: [],
            summary: "Arsitektur POS Kasir Kedai siap dibangun dengan arsitektur offline-first dan autentikasi PIN.",
          }),
        });
      },
    );

    // 1. Navigate to builder
    await page.goto(`/app/project/${PROJECT_ID}/builder`);

    // 2. Start adaptive planning
    await expect(page.getByRole("heading", { name: "Kasir Kedai" })).toBeVisible();
    await expect(page.getByText("Mulai Perencanaan Adaptif")).toBeVisible();
    await page.getByRole("button", { name: /mulai planning/i }).click();

    // 3. First question appears
    await expect(
      page.getByText("Metode autentikasi kasir apa yang digunakan?"),
    ).toBeVisible();
    await expect(page.getByText("Readiness Score: 35%")).toBeVisible();

    // 4. Select answer and submit
    await page.getByText("PIN 4-Digit per Kasir").click();
    await page.getByRole("button", { name: /simpan & lanjutkan/i }).click();

    // 5. Next question replaces previous, readiness increases, blueprint updates
    await expect(
      page.getByText("Apakah kasir harus tetap beroperasi saat internet terputus?"),
    ).toBeVisible();
    await expect(page.getByText("Readiness Score: 70%")).toBeVisible();

    // 6. Answer second question to reach ready state
    await page.getByText("Ya, wajib offline-first dengan sinkronisasi otomatis").click();
    await page.getByRole("button", { name: /simpan & lanjutkan/i }).click();

    // 7. Ready state reached
    await expect(page.getByText("Sesi Perencanaan Selesai")).toBeVisible();
    await expect(page.getByText("Readiness Score: 95%")).toBeVisible();
    await expect(page.getByText("Siap Generate").first()).toBeVisible();

    // 8. Open review summary modal
    await page.getByRole("button", { name: /review & generate build pack/i }).click();
    await expect(page.getByText("Review Kesiapan Build Pack")).toBeVisible();
    await expect(
      page.getByText(/Arsitektur POS Kasir Kedai siap dibangun/i),
    ).toBeVisible();
    await page.getByRole("button", { name: /tutup & lanjutkan edit/i }).click();
    await expect(page.getByText("Review Kesiapan Build Pack")).not.toBeVisible();
  });

  test("preserves answer draft in sessionStorage across page reload", async ({
    page,
  }) => {
    await installSession(page);

    await page.route(`**/api/v1/projects/${PROJECT_ID}`, async (route) => {
      await route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({ project: baseProject }),
      });
    });

    await page.route(
      `**/api/v1/planning-sessions/${SESSION_ID}`,
      async (route) => {
        await route.fulfill({
          contentType: "application/json",
          body: JSON.stringify({ session: initialSession, answersHistory: [] }),
        });
      },
    );

    await page.addInitScript(
      ({ sessId, projId }) => {
        localStorage.setItem(`rangkai_active_session_${projId}`, sessId);
      },
      { sessId: SESSION_ID, projId: PROJECT_ID },
    );

    await page.goto(`/app/project/${PROJECT_ID}/builder`);

    await expect(
      page.getByText("Metode autentikasi kasir apa yang digunakan?"),
    ).toBeVisible();

    // Select option (saves draft to sessionStorage)
    await page.getByText("PIN 4-Digit per Kasir").click();

    // Reload page
    await page.reload();

    // Verify option remains selected after reload
    await expect(
      page.getByText("Metode autentikasi kasir apa yang digunakan?"),
    ).toBeVisible();
    const pinOption = page.locator('div[role="radio"]').first();
    await expect(pinOption).toHaveAttribute("aria-checked", "true");
  });

  test("outline fallback and view switcher work smoothly", async ({ page }) => {
    await installSession(page);

    await page.route(`**/api/v1/projects/${PROJECT_ID}`, async (route) => {
      await route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({ project: baseProject }),
      });
    });

    await page.route(
      `**/api/v1/planning-sessions/${SESSION_ID}`,
      async (route) => {
        await route.fulfill({
          contentType: "application/json",
          body: JSON.stringify({ session: initialSession, answersHistory: [] }),
        });
      },
    );

    await page.addInitScript(
      ({ sessId, projId }) => {
        localStorage.setItem(`rangkai_active_session_${projId}`, sessId);
      },
      { sessId: SESSION_ID, projId: PROJECT_ID },
    );

    await page.goto(`/app/project/${PROJECT_ID}/builder`);

    await expect(
      page.getByText("Metode autentikasi kasir apa yang digunakan?"),
    ).toBeVisible();

    // On mobile, switch to Blueprint tab first if needed
    const mobileBlueprintTab = page.getByRole("button", {
      name: "Blueprint",
      exact: true,
    });
    if (await mobileBlueprintTab.isVisible()) {
      await mobileBlueprintTab.click();
    }

    // Switch to Outline view
    await page.getByRole("button", { name: /outline/i }).first().click();
    await expect(page.getByText("Kasir Kedai Core")).toBeVisible();
    await expect(page.getByText("Confirmed").first()).toBeVisible();

    // Switch back to Canvas Graph
    await page.getByRole("button", { name: /graph/i }).first().click();
    await expect(page.getByText("Kasir Kedai Core")).toBeVisible();
  });

  test("handles non-existent or unauthorized project safely", async ({ page }) => {
    await installSession(page);

    await page.route(`**/api/v1/projects/invalid-id`, async (route) => {
      await route.fulfill({
        status: 404,
        contentType: "application/json",
        body: JSON.stringify({
          error: {
            code: "NOT_FOUND",
            message: "Project tidak ditemukan atau tidak memiliki akses.",
          },
        }),
      });
    });

    await page.goto("/app/project/invalid-id/builder");

    await expect(page.getByText("Project Tidak Ditemukan")).toBeVisible();
    await expect(page.getByRole("link", { name: /kembali ke dashboard/i })).toBeVisible();
  });
});
