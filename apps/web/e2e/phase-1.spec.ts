import { expect, test, type Page } from "@playwright/test";

const NOW = "2026-08-11T08:00:00.000Z";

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

test("preserves a landing idea through the login handoff", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Punya ide software apa hari ini?").fill("POS sederhana untuk warung");
  await page.getByRole("button", { name: "Urai Ide Sekarang" }).click();

  await expect(page).toHaveURL(/\/login\?returnTo=/);
  await expect(page.getByRole("heading", { name: "Simpan ide, lanjut merangkai." })).toBeVisible();
  await expect(page.evaluate(() => sessionStorage.getItem("rangkai.pending-idea"))).resolves.toBe("POS sederhana untuk warung");
});

test("landing remains usable at its project breakpoints", async ({ page }, testInfo) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByLabel("Contoh blueprint")).toBeVisible();
  await expect(page.getByRole("button", { name: "Urai Ide Sekarang" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({
    fullPage: true,
    path: `artifacts/phase-1/landing-${testInfo.project.name}.png`,
  });
});

test("authenticated dashboard exposes project capacity and actions", async ({ page }, testInfo) => {
  await installSession(page);
  await page.route("**/api/v1/projects/", async (route) => {
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({
        activeCount: 2,
        activeLimit: 3,
        projects: [
          {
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
          },
          {
            id: "25a677fd-0b9c-431b-87f5-abdefdf30a1f",
            ownerId: "271a583a-92ca-45d7-a1ab-e1bb9cb92065",
            name: "Dashboard Stok",
            slug: "dashboard-stok-25a677fd",
            subtype: "dashboard_internal",
            status: "planning",
            planningDepth: "deep",
            engineeringStyle: "rigorous",
            outputLanguage: "id",
            currentRevisionId: null,
            createdAt: NOW,
            updatedAt: NOW,
            archivedAt: null,
          },
          {
            id: "863219f6-3711-4425-a37f-c01c4639fed3",
            ownerId: "271a583a-92ca-45d7-a1ab-e1bb9cb92065",
            name: "Landing Lama",
            slug: "landing-lama-863219f6",
            subtype: "landing_company",
            status: "archived",
            planningDepth: "quick",
            engineeringStyle: "lean",
            outputLanguage: "id",
            currentRevisionId: null,
            createdAt: NOW,
            updatedAt: NOW,
            archivedAt: NOW,
          },
        ],
      }),
    });
  });

  await page.goto("/app");
  await expect(page.getByRole("heading", { name: "Project Register" })).toBeVisible();
  await expect(page.getByText("2 dari 3 aktif")).toBeVisible();
  await expect(page.getByRole("link", { name: "Buka Kasir Kedai" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({
    fullPage: true,
    path: `artifacts/phase-1/dashboard-${testInfo.project.name}.png`,
  });
});
