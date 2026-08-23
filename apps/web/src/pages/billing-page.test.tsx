import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BillingPage } from "./billing-page";
import type { BillingApi } from "../lib/billing-api";

describe("BillingPage Component Integration", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders plan options and triggers checkout", async () => {
    const mockApi: BillingApi = {
      getStatus: vi.fn().mockResolvedValue({
        userId: "271a583a-92ca-45d7-a1ab-e1bb9cb92065",
        plan: "basic",
        activeEntitlement: null,
        isPro: false,
        daysRemaining: 0,
        payments: [],
      }),
      createCheckout: vi.fn().mockResolvedValue({
        orderId: "ORDER-TEST-999",
        amountIdr: 149000,
        token: "snap_token_999",
        redirectUrl: "https://app.sandbox.midtrans.com/snap/v2/vtweb/snap_token_999",
      }),
    };

    render(<BillingPage api={mockApi} />);

    await waitFor(() => {
      expect(screen.getByText("Paket & Langganan Rangkai Pro")).toBeDefined();
      expect(screen.getByText("Rangkai Basic (Gratis)")).toBeDefined();
      expect(screen.getByText("Rangkai Pro — 30 Hari")).toBeDefined();
      expect(screen.getByText("Rangkai Pro — 90 Hari")).toBeDefined();
    });

    // Click checkout 30 days
    fireEvent.click(screen.getByRole("button", { name: "Pilih Pro 30 Hari" }));

    await waitFor(() => {
      expect(mockApi.createCheckout).toHaveBeenCalledWith("pro_30");
      expect(screen.getByText("✓ Tagihan Checkout Dibuat")).toBeDefined();
      expect(screen.getByText("Buka Pembayaran Midtrans →")).toBeDefined();
    });
  });

  it("renders active Pro status and remaining days", async () => {
    const mockApi: BillingApi = {
      getStatus: vi.fn().mockResolvedValue({
        userId: "271a583a-92ca-45d7-a1ab-e1bb9cb92065",
        plan: "pro",
        activeEntitlement: {
          id: "ent-1",
          plan: "pro",
          status: "active",
          startsAt: "2026-08-20T00:00:00.000Z",
          endsAt: "2026-09-19T00:00:00.000Z",
          hostedPackLimit: 30,
        },
        isPro: true,
        daysRemaining: 27,
        payments: [
          {
            id: "pay-1",
            merchantOrderId: "ORDER-12345",
            productId: "pro_30",
            durationDays: 30,
            amountIdr: 149000,
            status: "settled",
            settledAt: "2026-08-20T00:05:00.000Z",
            createdAt: "2026-08-20T00:00:00.000Z",
          },
        ],
      }),
      createCheckout: vi.fn(),
    };

    render(<BillingPage api={mockApi} />);

    await waitFor(() => {
      expect(screen.getByText("Rangkai Pro (Aktif)")).toBeDefined();
      expect(screen.getByText("Pro Member")).toBeDefined();
      expect(screen.getByText(/Masa aktif Pro tersisa 27 hari/)).toBeDefined();
      expect(screen.getByText("ORDER-12345")).toBeDefined();
      expect(screen.getByText("Lunas")).toBeDefined();
    });
  });
});
