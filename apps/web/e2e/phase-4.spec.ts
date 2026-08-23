import { expect, test, type Page } from "@playwright/test";

const USER_ID = "271a583a-92ca-45d7-a1ab-e1bb9cb92065";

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

test.describe("Phase 4: Usage Ledger & BYOK Settings E2E", () => {
  let storedCredentials: Array<{
    id: string;
    provider: string;
    lastFour: string;
    validationStatus: string;
    validatedAt: string;
    createdAt: string;
  }> = [];

  test.beforeEach(async ({ page }) => {
    storedCredentials = [];
    await installSession(page);

    // Mock usage endpoint
    await page.route("**/api/v1/settings/usage", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          summary: {
            userId: USER_ID,
            plan: "basic",
            lifetimeBasicPacksUsed: 2,
            lifetimeBasicPacksRemaining: 3,
            hostedPackLimit: 5,
            canGeneratePack: true,
          },
        }),
      });
    });

    // Mock credentials list endpoint
    await page.route("**/api/v1/settings/ai-credentials", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          credentials: storedCredentials,
        }),
      });
    });

    // Mock validate endpoint
    await page.route("**/api/v1/settings/ai-credentials/gemini/validate", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ valid: true }),
      });
    });

    // Mock save credential endpoint
    await page.route("**/api/v1/settings/ai-credentials/gemini", async (route) => {
      const method = route.request().method();
      if (method === "PUT") {
        const cred = {
          id: "cred-uuid-1",
          provider: "gemini",
          lastFour: "9999",
          validationStatus: "valid",
          validatedAt: "2026-08-23T00:00:00.000Z",
          createdAt: "2026-08-23T00:00:00.000Z",
        };
        storedCredentials = [cred];
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ credential: cred }),
        });
      } else if (method === "DELETE") {
        storedCredentials = [];
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ success: true }),
        });
      }
    });
  });

  test("P4-E2E-01: Displays quota progress and allows validating, saving, and deleting BYOK key", async ({ page }) => {
    await page.goto("/app/settings/ai");

    // Header & Usage checks
    await expect(page.locator("h1")).toContainText("Pengaturan AI & Kuota Penggunaan");
    await expect(page.getByText("Rangkai Basic (Lifetime)")).toBeVisible();
    await expect(page.getByText("2 dari 5 Build Pack gratis terpakai")).toBeVisible();
    await expect(page.getByText("Sisa 3 Kuota")).toBeVisible();

    // BYOK Section check
    await expect(page.getByText("Bring Your Own Key (BYOK) — Google Gemini")).toBeVisible();
    const keyInput = page.getByPlaceholder("AIzaSy...");
    await expect(keyInput).toBeVisible();

    // Fill key & test connection
    await keyInput.fill("AIzaSyD-playwright-test-gemini-key-9999");
    await page.getByRole("button", { name: "Uji Koneksi" }).click();
    await expect(page.getByText("✓ Kunci API valid dan siap digunakan!")).toBeVisible();

    // Save key
    await page.getByRole("button", { name: "Simpan Kunci Terenkripsi" }).click();
    await expect(page.getByText("✓ Kunci API Gemini berhasil dienkripsi dan disimpan.")).toBeVisible();
    await expect(page.getByText("Terpasang & Terenkripsi")).toBeVisible();
    await expect(page.getByText("•••• •••• •••• 9999")).toBeVisible();

    // Delete key
    await page.getByRole("button", { name: "Hapus Kunci" }).click();
    await expect(page.getByText("Kunci API telah dihapus dari sistem.")).toBeVisible();
    await expect(page.getByPlaceholder("AIzaSy...")).toBeVisible();
  });
});
