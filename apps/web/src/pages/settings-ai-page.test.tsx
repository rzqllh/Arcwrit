import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SettingsAiPage } from "./settings-ai-page";
import type { SettingsApi } from "../lib/settings-api";

describe("SettingsAiPage Component Integration", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders usage ledger summary and BYOK card", async () => {
    const mockApi: SettingsApi = {
      getUsage: vi.fn().mockResolvedValue({
        userId: "271a583a-92ca-45d7-a1ab-e1bb9cb92065",
        plan: "basic",
        lifetimeBasicPacksUsed: 2,
        lifetimeBasicPacksRemaining: 3,
        hostedPackLimit: 5,
        canGeneratePack: true,
      }),
      getAiCredentials: vi.fn().mockResolvedValue([]),
      validateGeminiKey: vi.fn(),
      saveGeminiKey: vi.fn(),
      deleteGeminiKey: vi.fn(),
    };

    render(<SettingsAiPage api={mockApi} />);

    await waitFor(() => {
      expect(
        screen.getByText("Pengaturan AI & Kuota Penggunaan"),
      ).toBeDefined();
      expect(screen.getByText("Rangkai Basic (Lifetime)")).toBeDefined();
      expect(
        screen.getByText("2 dari 5 Build Pack gratis terpakai"),
      ).toBeDefined();
      expect(screen.getByText("Sisa 3 Kuota")).toBeDefined();
    });

    expect(
      screen.getByText("Bring Your Own Key (BYOK) — Google Gemini"),
    ).toBeDefined();
    expect(screen.getByPlaceholderText("AIzaSy...")).toBeDefined();
  });

  it("validates and saves Gemini API key", async () => {
    const mockApi: SettingsApi = {
      getUsage: vi.fn().mockResolvedValue({
        userId: "271a583a-92ca-45d7-a1ab-e1bb9cb92065",
        plan: "basic",
        lifetimeBasicPacksUsed: 0,
        lifetimeBasicPacksRemaining: 5,
        hostedPackLimit: 5,
        canGeneratePack: true,
      }),
      getAiCredentials: vi.fn().mockResolvedValue([]),
      validateGeminiKey: vi.fn().mockResolvedValue(true),
      saveGeminiKey: vi.fn().mockResolvedValue({
        id: "cred-1",
        provider: "gemini",
        lastFour: "9999",
        validationStatus: "valid",
        validatedAt: "2026-08-23T00:00:00.000Z",
        createdAt: "2026-08-23T00:00:00.000Z",
      }),
      deleteGeminiKey: vi.fn(),
    };

    render(<SettingsAiPage api={mockApi} />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText("AIzaSy...")).toBeDefined();
    });

    const input = screen.getByPlaceholderText("AIzaSy...");
    fireEvent.change(input, { target: { value: "AIzaSyD-valid-test-key-9999" } });

    // Validate key
    fireEvent.click(screen.getByRole("button", { name: "Uji Koneksi" }));
    await waitFor(() => {
      expect(mockApi.validateGeminiKey).toHaveBeenCalledWith(
        "AIzaSyD-valid-test-key-9999",
      );
      expect(
        screen.getByText("✓ Kunci API valid dan siap digunakan!"),
      ).toBeDefined();
    });

    // Save key
    fireEvent.click(
      screen.getByRole("button", { name: "Simpan Kunci Terenkripsi" }),
    );
    await waitFor(() => {
      expect(mockApi.saveGeminiKey).toHaveBeenCalledWith(
        "AIzaSyD-valid-test-key-9999",
      );
      expect(screen.getByText(/•••• •••• •••• 9999/)).toBeDefined();
      expect(screen.getByText("Terpasang & Terenkripsi")).toBeDefined();
    });
  });
});
