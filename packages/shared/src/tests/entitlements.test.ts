import { describe, it, expect } from "vitest";
import {
  calculateProSlices,
  canCreateProject,
  canConsumeHostedPack,
  calculateUsageConsumption,
  refundOnArchiveOrDelete,
  BASIC_USAGE_PERIOD_KEY,
  BASIC_HOSTED_USAGE_PERIOD,
  createProEntitlementSlices,
  getRemainingHostedPacks,
  getRefinementAllowance,
  canUseHostedRefinement,
  reserveHostedUsage,
  validateCreditAdjustment,
  type UsageLedgerEntry,
  type HostedUsageReservationRequest,
  type HostedUsageReservationContext,
} from "../domain/entitlements";

const reservationNow = "2026-08-11T00:00:00.000Z";
const basicReservationContext = {
  now: reservationNow,
  authorizedPeriods: [{ userId: "user-1", period: BASIC_HOSTED_USAGE_PERIOD }],
} satisfies HostedUsageReservationContext;

const committedPack: UsageLedgerEntry = {
  id: "ledger-pack-1",
  userId: "user-1",
  projectId: "project-1",
  planningSessionId: "session-1",
  periodKey: BASIC_USAGE_PERIOD_KEY,
  kind: "pack",
  status: "committed",
  fundingSource: "hosted",
  amount: 1,
  idempotencyKey: "pack-1",
  buildPackId: "build-pack-1",
  createdAt: "2026-08-11T00:00:00.000Z",
  updatedAt: "2026-08-11T00:00:00.000Z",
};

describe("Entitlements Policy", () => {
  it("calculates 30-day and 90-day Pro slices correctly", () => {
    expect(calculateProSlices(30)).toBe(1);
    expect(calculateProSlices(90)).toBe(3);
    expect(() => calculateProSlices(60)).toThrow();
  });

  it("enforces Basic active project limit of 3", () => {
    expect(canCreateProject(2, "basic")).toBe(true);
    expect(canCreateProject(3, "basic")).toBe(false);
    expect(canCreateProject(10, "pro")).toBe(true);
  });

  it("enforces Basic hosted pack limit of 5 lifetime", () => {
    expect(canConsumeHostedPack("basic", 4, 0)).toBe(true);
    expect(canConsumeHostedPack("basic", 5, 0)).toBe(false);
  });

  it("enforces Pro hosted pack limit of 30 per slice", () => {
    expect(canConsumeHostedPack("pro", 10, 29)).toBe(true);
    expect(canConsumeHostedPack("pro", 10, 30)).toBe(false);
  });

  it("ensures BYOK consumes 0 hosted credits", () => {
    expect(calculateUsageConsumption("byok")).toBe(0);
    expect(calculateUsageConsumption("hosted")).toBe(1);
  });

  it("ensures archiving/deleting refunds 0 credits", () => {
    expect(refundOnArchiveOrDelete()).toBe(0);
  });

  it("creates consecutive non-overlapping Pro entitlement slices", () => {
    const slices = createProEntitlementSlices("2026-08-11T00:00:00.000Z", 90);

    expect(slices).toEqual([
      {
        plan: "pro",
        periodKey: "pro:2026-08-11T00:00:00.000Z",
        startsAt: "2026-08-11T00:00:00.000Z",
        endsAt: "2026-09-10T00:00:00.000Z",
        hostedPackLimit: 30,
      },
      {
        plan: "pro",
        periodKey: "pro:2026-09-10T00:00:00.000Z",
        startsAt: "2026-09-10T00:00:00.000Z",
        endsAt: "2026-10-10T00:00:00.000Z",
        hostedPackLimit: 30,
      },
      {
        plan: "pro",
        periodKey: "pro:2026-10-10T00:00:00.000Z",
        startsAt: "2026-10-10T00:00:00.000Z",
        endsAt: "2026-11-09T00:00:00.000Z",
        hostedPackLimit: 30,
      },
    ]);
  });

  it("does not roll unused Pro credits into the next slice", () => {
    const slices = createProEntitlementSlices("2026-08-11T00:00:00.000Z", 90);
    const entries: UsageLedgerEntry[] = [
      { ...committedPack, id: "old-pack", periodKey: slices[0].periodKey },
      { ...committedPack, id: "current-pack", periodKey: slices[1].periodKey },
    ];

    expect(getRemainingHostedPacks(slices[1], entries, "user-1")).toBe(29);
  });

  it("uses one lifetime Basic usage period", () => {
    expect(BASIC_USAGE_PERIOD_KEY).toBe("lifetime_basic");
    expect(
      getRemainingHostedPacks(
        BASIC_HOSTED_USAGE_PERIOD,
        [committedPack],
        "user-1",
      ),
    ).toBe(4);
  });

  it("counts hosted usage only for the owning account", () => {
    const otherAccountPack: UsageLedgerEntry = {
      ...committedPack,
      id: "other-account-pack",
      userId: "user-2",
      idempotencyKey: "other-account-key",
    };

    expect(
      getRemainingHostedPacks(
        BASIC_HOSTED_USAGE_PERIOD,
        [committedPack, otherAccountPack],
        "user-1",
      ),
    ).toBe(4);
  });

  it("replays an existing usage reservation idempotently", () => {
    const request = {
      reservationId: "ledger-reservation-1",
      userId: "user-1",
      projectId: "project-1",
      planningSessionId: "session-1",
      periodKey: BASIC_USAGE_PERIOD_KEY,
      kind: "pack" as const,
      idempotencyKey: "finalize-project-1",
    };
    const first = reserveHostedUsage([], request, basicReservationContext);
    const replay = reserveHostedUsage(
      [first.entry],
      request,
      basicReservationContext,
    );

    expect(first.created).toBe(true);
    expect(replay).toEqual({ entry: first.entry, created: false });
  });

  it("rejects reuse of an idempotency key for different usage", () => {
    const request = {
      reservationId: "ledger-reservation-1",
      userId: "user-1",
      projectId: "project-1",
      planningSessionId: "session-1",
      periodKey: BASIC_USAGE_PERIOD_KEY,
      kind: "pack" as const,
      idempotencyKey: "finalize-project-1",
    };
    const existing = reserveHostedUsage(
      [],
      request,
      basicReservationContext,
    ).entry;

    expect(() =>
      reserveHostedUsage(
        [existing],
        {
          ...request,
          projectId: "project-2",
        },
        basicReservationContext,
      ),
    ).toThrow("Idempotency key already used for a different usage reservation");
  });

  it("rejects pack reservations after the Basic or Pro period quota is held", () => {
    const request: HostedUsageReservationRequest = {
      reservationId: "ledger-over-limit",
      userId: "user-1",
      periodKey: BASIC_USAGE_PERIOD_KEY,
      kind: "pack",
      idempotencyKey: "pack-over-limit",
    };
    const basicEntries = Array.from({ length: 5 }, (_, index) => ({
      ...committedPack,
      id: `basic-pack-${index + 1}`,
      idempotencyKey: `basic-pack-key-${index + 1}`,
    }));
    const [proPeriod] = createProEntitlementSlices(
      "2026-08-11T00:00:00.000Z",
      30,
    );
    const proEntries = Array.from({ length: 30 }, (_, index) => ({
      ...committedPack,
      id: `pro-pack-${index + 1}`,
      periodKey: proPeriod.periodKey,
      idempotencyKey: `pro-pack-key-${index + 1}`,
    }));
    const proContext: HostedUsageReservationContext = {
      now: reservationNow,
      authorizedPeriods: [
        {
          userId: "user-1",
          entitlementId: "entitlement-pro-1",
          period: proPeriod,
        },
      ],
    };

    expect(() =>
      reserveHostedUsage(basicEntries, request, basicReservationContext),
    ).toThrow("Hosted pack quota exhausted for period lifetime_basic");
    expect(() =>
      reserveHostedUsage(
        proEntries,
        { ...request, periodKey: proPeriod.periodKey },
        proContext,
      ),
    ).toThrow(
      "Hosted pack quota exhausted for period pro:2026-08-11T00:00:00.000Z",
    );
  });

  it("rejects arbitrary or inactive usage periods", () => {
    const request: HostedUsageReservationRequest = {
      reservationId: "ledger-forged-period",
      userId: "user-1",
      periodKey: "pro:forged-period",
      kind: "pack",
      idempotencyKey: "forged-period-key",
    };

    expect(() =>
      reserveHostedUsage([], request, basicReservationContext),
    ).toThrow("Invalid hosted usage period");

    const [activePeriod] = createProEntitlementSlices(
      "2026-08-11T00:00:00.000Z",
      30,
    );
    expect(() =>
      reserveHostedUsage(
        [],
        { ...request, periodKey: activePeriod.periodKey },
        {
          now: reservationNow,
          authorizedPeriods: [
            {
              userId: "user-2",
              entitlementId: "entitlement-other-user",
              period: activePeriod,
            },
          ],
        },
      ),
    ).toThrow("Invalid hosted usage period");

    const [expiredPeriod] = createProEntitlementSlices(
      "2026-01-01T00:00:00.000Z",
      30,
    );
    expect(() =>
      reserveHostedUsage(
        [],
        { ...request, periodKey: expiredPeriod.periodKey },
        {
          now: reservationNow,
          authorizedPeriods: [
            {
              userId: "user-1",
              entitlementId: "entitlement-expired",
              period: expiredPeriod,
            },
          ],
        },
      ),
    ).toThrow("Invalid hosted usage period");

    const extendedPeriod = {
      plan: "pro",
      periodKey: "pro:2026-08-11T00:00:00.000Z",
      hostedPackLimit: 30,
      startsAt: "2026-08-11T00:00:00.000Z",
      endsAt: "2036-08-11T00:00:00.000Z",
    } as const;
    expect(() =>
      reserveHostedUsage(
        [],
        { ...request, periodKey: extendedPeriod.periodKey },
        {
          now: reservationNow,
          authorizedPeriods: [
            {
              userId: "user-1",
              entitlementId: "entitlement-extended",
              period: extendedPeriod,
            },
          ],
        },
      ),
    ).toThrow("Invalid hosted usage period");
  });

  it("replays an existing reservation after its Pro slice expires", () => {
    const [period] = createProEntitlementSlices("2026-08-11T00:00:00.000Z", 30);
    const request: HostedUsageReservationRequest = {
      reservationId: "ledger-pro-replay",
      userId: "user-1",
      periodKey: period.periodKey,
      kind: "pack",
      idempotencyKey: "pro-replay-key",
    };
    const authorization = {
      userId: "user-1",
      entitlementId: "entitlement-pro-replay",
      period,
    } as const;
    const first = reserveHostedUsage([], request, {
      now: "2026-08-12T00:00:00.000Z",
      authorizedPeriods: [authorization],
    });

    expect(
      reserveHostedUsage([first.entry], request, {
        now: "2026-10-12T00:00:00.000Z",
        authorizedPeriods: [authorization],
      }),
    ).toEqual({ entry: first.entry, created: false });
    expect(first.entry.entitlementId).toBe("entitlement-pro-replay");
  });

  it("reserves refinements only against a committed parent Build Pack with capacity", () => {
    const request: HostedUsageReservationRequest = {
      reservationId: "ledger-refinement-1",
      userId: "user-1",
      projectId: "project-1",
      periodKey: BASIC_USAGE_PERIOD_KEY,
      kind: "refinement",
      idempotencyKey: "refine-build-pack-1",
      parentBuildPackId: "build-pack-1",
    };

    expect(() =>
      reserveHostedUsage([], request, basicReservationContext),
    ).toThrow(
      "Hosted refinement requires a committed parent Build Pack with remaining capacity",
    );

    const reserved = reserveHostedUsage(
      [committedPack],
      request,
      basicReservationContext,
    );
    expect(reserved.entry.parentBuildPackId).toBe("build-pack-1");

    const exhaustedRefinements: UsageLedgerEntry[] = Array.from(
      { length: 5 },
      (_, index) => ({
        ...reserved.entry,
        id: `refinement-${index + 1}`,
        idempotencyKey: `refinement-key-${index + 1}`,
      }),
    );
    expect(() =>
      reserveHostedUsage(
        [committedPack, ...exhaustedRefinements],
        {
          ...request,
          reservationId: "ledger-refinement-6",
          idempotencyKey: "refinement-key-6",
        },
        basicReservationContext,
      ),
    ).toThrow(
      "Hosted refinement requires a committed parent Build Pack with remaining capacity",
    );
  });

  it("limits hosted refinements per committed Build Pack and ignores other packs", () => {
    const refinements: UsageLedgerEntry[] = Array.from(
      { length: 5 },
      (_, index) => ({
        ...committedPack,
        id: `refinement-${index + 1}`,
        kind: "refinement",
        idempotencyKey: `refinement-key-${index + 1}`,
        parentBuildPackId: "build-pack-1",
      }),
    );
    const otherPackRefinement: UsageLedgerEntry = {
      ...refinements[0],
      id: "other-refinement",
      idempotencyKey: "other-refinement-key",
      parentBuildPackId: "build-pack-2",
    };

    expect(
      getRefinementAllowance(
        "hosted",
        [committedPack, ...refinements, otherPackRefinement],
        "build-pack-1",
        "user-1",
      ),
    ).toEqual({ allowed: false, remaining: 0 });
  });

  it("does not grant hosted refinement slots before a pack is committed", () => {
    expect(
      getRefinementAllowance(
        "hosted",
        [{ ...committedPack, status: "reserved" }],
        "build-pack-1",
        "user-1",
      ),
    ).toEqual({ allowed: false, remaining: 0 });
    expect(canUseHostedRefinement([], "build-pack-1", "user-1")).toEqual({
      allowed: false,
      remaining: 0,
    });
  });

  it("reports whether a hosted Build Pack still has refinement capacity", () => {
    expect(
      canUseHostedRefinement([committedPack], "build-pack-1", "user-1"),
    ).toEqual({ allowed: true, remaining: 5 });
  });

  it("does not artificially limit BYOK refinements", () => {
    expect(
      getRefinementAllowance("byok", [], "build-pack-1", "user-1"),
    ).toEqual({
      allowed: true,
      remaining: null,
    });
  });

  it("does not grant hosted refinements from another account pack", () => {
    expect(
      getRefinementAllowance(
        "hosted",
        [{ ...committedPack, userId: "user-2" }],
        "build-pack-1",
        "user-1",
      ),
    ).toEqual({ allowed: false, remaining: 0 });
  });

  it("requires complete auditable credit adjustments", () => {
    expect(
      validateCreditAdjustment({
        actorId: "support-1",
        reason: "Restore credit after confirmed provider outage",
        amount: 1,
        timestamp: "2026-08-11T00:00:00.000Z",
      }).valid,
    ).toBe(true);
    expect(
      validateCreditAdjustment({
        actorId: "",
        reason: "",
        amount: 0,
        timestamp: "not-a-timestamp",
      }).errors,
    ).toEqual([
      "Credit adjustment actor is required",
      "Credit adjustment reason is required",
      "Credit adjustment amount must be a non-zero integer",
      "Credit adjustment timestamp must be an ISO date-time",
    ]);
  });

  it("rejects parseable timestamps that are not ISO date-times with a timezone", () => {
    for (const timestamp of [
      "2026-08-11",
      "08/11/2026",
      "2026-08-11T00:00:00",
    ]) {
      expect(
        validateCreditAdjustment({
          actorId: "support-1",
          reason: "Manual adjustment",
          amount: 1,
          timestamp,
        }).errors,
      ).toContain("Credit adjustment timestamp must be an ISO date-time");
    }
  });
});
