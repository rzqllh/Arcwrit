import { describe, expect, it } from "vitest";
import { MemoryBillingStore } from "./billing-store";

describe("BillingStore & Entitlement Grants", () => {
  const USER_ID = "271a583a-92ca-45d7-a1ab-e1bb9cb92065";

  it("creates payment and retrieves by merchantOrderId", async () => {
    const store = new MemoryBillingStore();
    const payment = await store.createPayment({
      userId: USER_ID,
      merchantOrderId: "ORDER-101",
      productId: "pro_30",
      durationDays: 30,
      amountIdr: 149000,
    });

    expect(payment.merchantOrderId).toBe("ORDER-101");
    expect(payment.status).toBe("pending");
    expect(payment.amountIdr).toBe(149000);

    const fetched = await store.getPaymentByOrderId("ORDER-101");
    expect(fetched?.id).toBe(payment.id);
  });

  it("updates payment status to settled with timestamp", async () => {
    const store = new MemoryBillingStore();
    await store.createPayment({
      userId: USER_ID,
      merchantOrderId: "ORDER-102",
      productId: "pro_30",
      durationDays: 30,
      amountIdr: 149000,
    });

    const settledAt = new Date().toISOString();
    const updated = await store.updatePayment("ORDER-102", {
      status: "settled",
      midtransTransactionId: "trx-999",
      settledAt,
    });

    expect(updated.status).toBe("settled");
    expect(updated.midtransTransactionId).toBe("trx-999");
    expect(updated.settledAt).toBe(settledAt);
  });

  it("grants and extends active Pro entitlement", async () => {
    const store = new MemoryBillingStore();

    // 1. Initial 30 days grant
    const ent1 = await store.grantOrExtendEntitlement({
      userId: USER_ID,
      durationDays: 30,
      sourcePaymentId: "pay-1",
    });

    expect(ent1.plan).toBe("pro");
    expect(ent1.status).toBe("active");
    expect(ent1.hostedPackLimit).toBe(30);

    const initialEndsAt = new Date(ent1.endsAt).getTime();
    expect(initialEndsAt).toBeGreaterThan(Date.now());

    // 2. Renewal / extension with 90 days
    const ent2 = await store.grantOrExtendEntitlement({
      userId: USER_ID,
      durationDays: 90,
      sourcePaymentId: "pay-2",
    });

    const extendedEndsAt = new Date(ent2.endsAt).getTime();
    const diffDays = Math.round((extendedEndsAt - initialEndsAt) / (1000 * 60 * 60 * 24));
    expect(diffDays).toBe(90);
    expect(ent2.hostedPackLimit).toBe(120); // 30 + 90
  });

  it("returns accurate billing summary for user", async () => {
    const store = new MemoryBillingStore();
    const summaryBasic = await store.getBillingSummary(USER_ID);
    expect(summaryBasic.plan).toBe("basic");
    expect(summaryBasic.isPro).toBe(false);
    expect(summaryBasic.daysRemaining).toBe(0);

    await store.grantOrExtendEntitlement({
      userId: USER_ID,
      durationDays: 30,
      sourcePaymentId: "pay-1",
    });

    const summaryPro = await store.getBillingSummary(USER_ID);
    expect(summaryPro.plan).toBe("pro");
    expect(summaryPro.isPro).toBe(true);
    expect(summaryPro.daysRemaining).toBeGreaterThanOrEqual(29);
  });
});
