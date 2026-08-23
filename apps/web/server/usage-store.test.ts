import { describe, expect, it } from "vitest";
import { MemoryUsageStore, UsageStoreError } from "./usage-store";

describe("UsageStore & Ledger Engine", () => {
  const USER_ID = "271a583a-92ca-45d7-a1ab-e1bb9cb92065";
  const OTHER_USER = "371a583a-92ca-45d7-a1ab-e1bb9cb92066";

  it("calculates initial Basic usage summary with 5 remaining credits", async () => {
    const store = new MemoryUsageStore();
    const summary = await store.getUsageSummary(USER_ID);

    expect(summary.plan).toBe("basic");
    expect(summary.lifetimeBasicPacksUsed).toBe(0);
    expect(summary.lifetimeBasicPacksRemaining).toBe(5);
    expect(summary.hostedPackLimit).toBe(5);
    expect(summary.canGeneratePack).toBe(true);
  });

  it("reserves and commits hosted pack usage transactionally", async () => {
    const store = new MemoryUsageStore();
    const reservation = await store.reserveUsage({
      userId: USER_ID,
      kind: "pack",
      idempotencyKey: "idem-pack-01",
      fundingSource: "hosted",
    });

    expect(reservation.status).toBe("reserved");
    expect(reservation.amount).toBe(1);
    expect(reservation.fundingSource).toBe("hosted");

    let summary = await store.getUsageSummary(USER_ID);
    expect(summary.lifetimeBasicPacksUsed).toBe(1);
    expect(summary.lifetimeBasicPacksRemaining).toBe(4);

    const committed = await store.commitUsage("idem-pack-01");
    expect(committed?.status).toBe("committed");

    summary = await store.getUsageSummary(USER_ID);
    expect(summary.lifetimeBasicPacksUsed).toBe(1);
    expect(summary.lifetimeBasicPacksRemaining).toBe(4);
  });

  it("releases reserved usage on failure and refunds quota", async () => {
    const store = new MemoryUsageStore();
    await store.reserveUsage({
      userId: USER_ID,
      kind: "pack",
      idempotencyKey: "idem-pack-fail",
      fundingSource: "hosted",
    });

    let summary = await store.getUsageSummary(USER_ID);
    expect(summary.lifetimeBasicPacksRemaining).toBe(4);

    const released = await store.releaseUsage("idem-pack-fail");
    expect(released?.status).toBe("released");

    summary = await store.getUsageSummary(USER_ID);
    expect(summary.lifetimeBasicPacksUsed).toBe(0);
    expect(summary.lifetimeBasicPacksRemaining).toBe(5);
  });

  it("returns existing record on duplicate idempotency key without double charging", async () => {
    const store = new MemoryUsageStore();
    const first = await store.reserveUsage({
      userId: USER_ID,
      kind: "pack",
      idempotencyKey: "idem-repeat",
      fundingSource: "hosted",
    });

    const second = await store.reserveUsage({
      userId: USER_ID,
      kind: "pack",
      idempotencyKey: "idem-repeat",
      fundingSource: "hosted",
    });

    expect(first.id).toBe(second.id);
    const summary = await store.getUsageSummary(USER_ID);
    expect(summary.lifetimeBasicPacksUsed).toBe(1);
    expect(summary.lifetimeBasicPacksRemaining).toBe(4);
  });

  it("throws error when other user tries to hijack existing idempotency key", async () => {
    const store = new MemoryUsageStore();
    await store.reserveUsage({
      userId: USER_ID,
      kind: "pack",
      idempotencyKey: "idem-user-1",
      fundingSource: "hosted",
    });

    await expect(
      store.reserveUsage({
        userId: OTHER_USER,
        kind: "pack",
        idempotencyKey: "idem-user-1",
        fundingSource: "hosted",
      }),
    ).rejects.toThrowError(UsageStoreError);
  });

  it("enforces maximum 5 lifetime Basic hosted packs", async () => {
    const store = new MemoryUsageStore();

    for (let i = 1; i <= 5; i++) {
      await store.reserveUsage({
        userId: USER_ID,
        kind: "pack",
        idempotencyKey: `idem-pack-${i}`,
        fundingSource: "hosted",
      });
      await store.commitUsage(`idem-pack-${i}`);
    }

    const summary = await store.getUsageSummary(USER_ID);
    expect(summary.lifetimeBasicPacksUsed).toBe(5);
    expect(summary.lifetimeBasicPacksRemaining).toBe(0);
    expect(summary.canGeneratePack).toBe(false);

    await expect(
      store.reserveUsage({
        userId: USER_ID,
        kind: "pack",
        idempotencyKey: "idem-pack-6",
        fundingSource: "hosted",
      }),
    ).rejects.toThrowError(UsageStoreError);
  });

  it("BYOK usage consumes 0 credits and does not decrement quota", async () => {
    const store = new MemoryUsageStore();
    const reservation = await store.reserveUsage({
      userId: USER_ID,
      kind: "pack",
      idempotencyKey: "idem-byok-01",
      fundingSource: "byok",
    });

    expect(reservation.amount).toBe(0);
    expect(reservation.fundingSource).toBe("byok");

    const summary = await store.getUsageSummary(USER_ID);
    expect(summary.lifetimeBasicPacksUsed).toBe(0);
    expect(summary.lifetimeBasicPacksRemaining).toBe(5);
  });
});
