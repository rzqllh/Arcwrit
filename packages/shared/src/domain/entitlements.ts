export const ENTITLEMENTS = {
  BASIC_HOSTED_PACK_LIMIT: 5,
  BASIC_ACTIVE_PROJECTS_LIMIT: 3,
  PRO_HOSTED_PACK_LIMIT: 30,
  PRO_ENTITLEMENT_DAYS_MONTHLY: 30,
  PRO_ENTITLEMENT_DAYS_QUARTERLY: 90,
  REFINEMENTS_PER_PACK: 5,
} as const;

export const ADMIN_EMAILS: readonly string[] = [
  "hrizqullah484@gmail.com",
];

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

export const BASIC_USAGE_PERIOD_KEY = "lifetime_basic" as const;

export type EntitlementPlan = "basic" | "pro";
export type FundingSource = "hosted" | "byok";
export type UsageKind = "pack" | "refinement" | "credit_adjustment";
export type UsageStatus = "reserved" | "committed" | "released";

export interface BasicHostedUsagePeriod {
  plan: "basic";
  periodKey: typeof BASIC_USAGE_PERIOD_KEY;
  hostedPackLimit: typeof ENTITLEMENTS.BASIC_HOSTED_PACK_LIMIT;
}

export interface ProEntitlementSlice {
  plan: "pro";
  periodKey: `pro:${string}`;
  hostedPackLimit: typeof ENTITLEMENTS.PRO_HOSTED_PACK_LIMIT;
  startsAt: string;
  endsAt: string;
}

export type HostedUsagePeriod = BasicHostedUsagePeriod | ProEntitlementSlice;

export type HostedUsagePeriodAuthorization =
  | {
      userId: string;
      period: BasicHostedUsagePeriod;
    }
  | {
      userId: string;
      entitlementId: string;
      period: ProEntitlementSlice;
    };

export interface HostedUsageReservationContext {
  now: string;
  authorizedPeriods: readonly HostedUsagePeriodAuthorization[];
}

export const BASIC_HOSTED_USAGE_PERIOD: BasicHostedUsagePeriod = {
  plan: "basic",
  periodKey: BASIC_USAGE_PERIOD_KEY,
  hostedPackLimit: ENTITLEMENTS.BASIC_HOSTED_PACK_LIMIT,
};

export interface UsageLedgerEntry {
  id: string;
  userId: string;
  projectId?: string;
  planningSessionId?: string;
  periodKey: string;
  kind: UsageKind;
  status: UsageStatus;
  fundingSource: FundingSource;
  amount: number;
  idempotencyKey: string;
  entitlementId?: string;
  buildPackId?: string;
  parentBuildPackId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface HostedUsageReservationRequest {
  reservationId: string;
  userId: string;
  projectId?: string;
  planningSessionId?: string;
  periodKey: string;
  kind: "pack" | "refinement";
  idempotencyKey: string;
  buildPackId?: string;
  parentBuildPackId?: string;
}

export interface CreditAdjustment {
  actorId: string;
  reason: string;
  amount: number;
  timestamp: string;
}

export function calculateProSlices(daysPurchased: number): number {
  if (daysPurchased === ENTITLEMENTS.PRO_ENTITLEMENT_DAYS_MONTHLY) return 1;
  if (daysPurchased === ENTITLEMENTS.PRO_ENTITLEMENT_DAYS_QUARTERLY) return 3;
  throw new Error("Invalid purchase duration. Only 30 or 90 days allowed.");
}

export function createProEntitlementSlices(
  startsAt: string,
  daysPurchased: number,
): ProEntitlementSlice[] {
  const normalizedStart = new Date(startsAt);
  if (Number.isNaN(normalizedStart.getTime())) {
    throw new Error("Invalid entitlement start date.");
  }

  const sliceCount = calculateProSlices(daysPurchased);
  const sliceDurationMs =
    ENTITLEMENTS.PRO_ENTITLEMENT_DAYS_MONTHLY * 24 * 60 * 60 * 1000;

  return Array.from({ length: sliceCount }, (_, index) => {
    const sliceStart = new Date(
      normalizedStart.getTime() + index * sliceDurationMs,
    );
    const sliceEnd = new Date(sliceStart.getTime() + sliceDurationMs);
    const startsAtIso = sliceStart.toISOString();

    return {
      plan: "pro",
      periodKey: `pro:${startsAtIso}`,
      startsAt: startsAtIso,
      endsAt: sliceEnd.toISOString(),
      hostedPackLimit: ENTITLEMENTS.PRO_HOSTED_PACK_LIMIT,
    };
  });
}

export function canCreateProject(
  activeProjectsCount: number,
  plan: EntitlementPlan,
): boolean {
  if (plan === "pro") return true;
  return activeProjectsCount < ENTITLEMENTS.BASIC_ACTIVE_PROJECTS_LIMIT;
}

export function canConsumeHostedPack(
  plan: EntitlementPlan,
  lifetimePacksConsumed: number,
  currentSlicePacksConsumed: number,
): boolean {
  if (plan === "basic") {
    return lifetimePacksConsumed < ENTITLEMENTS.BASIC_HOSTED_PACK_LIMIT;
  }
  return currentSlicePacksConsumed < ENTITLEMENTS.PRO_HOSTED_PACK_LIMIT;
}

export function getRemainingHostedPacks(
  period: HostedUsagePeriod,
  entries: readonly UsageLedgerEntry[],
  userId: string,
): number {
  const heldOrCommitted = entries
    .filter(
      (entry) =>
        entry.userId === userId &&
        entry.periodKey === period.periodKey &&
        entry.kind === "pack" &&
        entry.fundingSource === "hosted" &&
        entry.status !== "released",
    )
    .reduce((total, entry) => total + entry.amount, 0);

  return Math.max(0, period.hostedPackLimit - heldOrCommitted);
}

export function calculateUsageConsumption(
  fundingSource: FundingSource,
): number {
  return fundingSource === "byok" ? 0 : 1;
}

export function refundOnArchiveOrDelete(): number {
  return 0;
}

function reservationMatches(
  entry: UsageLedgerEntry,
  request: HostedUsageReservationRequest,
): boolean {
  return (
    entry.userId === request.userId &&
    entry.projectId === request.projectId &&
    entry.planningSessionId === request.planningSessionId &&
    entry.periodKey === request.periodKey &&
    entry.kind === request.kind &&
    entry.buildPackId === request.buildPackId &&
    entry.parentBuildPackId === request.parentBuildPackId &&
    entry.amount === 1 &&
    entry.fundingSource === "hosted"
  );
}

export function reserveHostedUsage(
  entries: readonly UsageLedgerEntry[],
  request: HostedUsageReservationRequest,
  context: HostedUsageReservationContext,
): { entry: UsageLedgerEntry; created: boolean } {
  const existing = entries.find(
    (entry) => entry.idempotencyKey === request.idempotencyKey,
  );
  if (existing) {
    if (!reservationMatches(existing, request)) {
      throw new Error(
        "Idempotency key already used for a different usage reservation",
      );
    }
    return { entry: existing, created: false };
  }

  const matchingAuthorizations = context.authorizedPeriods.filter(
    (authorization) =>
      authorization.userId === request.userId &&
      authorization.period.periodKey === request.periodKey,
  );
  if (matchingAuthorizations.length !== 1) {
    throw new Error("Invalid hosted usage period");
  }
  const authorization = matchingAuthorizations[0];
  assertValidHostedUsagePeriod(authorization.period, context.now);
  if (
    authorization.period.plan === "pro" &&
    !("entitlementId" in authorization && authorization.entitlementId.trim())
  ) {
    throw new Error("Invalid hosted usage period");
  }

  if (request.kind === "pack") {
    const remaining = getRemainingHostedPacks(
      authorization.period,
      entries,
      request.userId,
    );
    if (remaining === 0) {
      throw new Error(
        `Hosted pack quota exhausted for period ${request.periodKey}`,
      );
    }
  } else if (
    !request.parentBuildPackId ||
    !canUseHostedRefinement(entries, request.parentBuildPackId, request.userId)
      .allowed
  ) {
    throw new Error(
      "Hosted refinement requires a committed parent Build Pack with remaining capacity",
    );
  }

  const entry: UsageLedgerEntry = {
    id: request.reservationId,
    userId: request.userId,
    projectId: request.projectId,
    planningSessionId: request.planningSessionId,
    periodKey: request.periodKey,
    kind: request.kind,
    status: "reserved",
    fundingSource: "hosted",
    amount: 1,
    idempotencyKey: request.idempotencyKey,
    entitlementId:
      "entitlementId" in authorization
        ? authorization.entitlementId
        : undefined,
    buildPackId: request.buildPackId,
    parentBuildPackId: request.parentBuildPackId,
    createdAt: context.now,
    updatedAt: context.now,
  };

  return { entry, created: true };
}

export function getRefinementAllowance(
  fundingSource: FundingSource,
  entries: readonly UsageLedgerEntry[],
  buildPackId: string,
  userId: string,
): { allowed: boolean; remaining: number | null } {
  if (fundingSource === "byok") {
    return { allowed: true, remaining: null };
  }

  const hasCommittedHostedPack = entries.some(
    (entry) =>
      entry.kind === "pack" &&
      entry.userId === userId &&
      entry.status === "committed" &&
      entry.fundingSource === "hosted" &&
      entry.buildPackId === buildPackId,
  );
  if (!hasCommittedHostedPack) {
    return { allowed: false, remaining: 0 };
  }

  const usedOrReserved = entries.filter(
    (entry) =>
      entry.kind === "refinement" &&
      entry.userId === userId &&
      entry.status !== "released" &&
      entry.fundingSource === "hosted" &&
      entry.parentBuildPackId === buildPackId,
  ).length;
  const remaining = Math.max(
    0,
    ENTITLEMENTS.REFINEMENTS_PER_PACK - usedOrReserved,
  );

  return { allowed: remaining > 0, remaining };
}

export function canUseHostedRefinement(
  entries: readonly UsageLedgerEntry[],
  buildPackId: string,
  userId: string,
): { allowed: boolean; remaining: number } {
  const allowance = getRefinementAllowance(
    "hosted",
    entries,
    buildPackId,
    userId,
  );
  return {
    allowed: allowance.allowed,
    remaining: allowance.remaining ?? 0,
  };
}

function isStrictIsoDateTime(value: string): boolean {
  const match = value.match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|[+-](\d{2}):(\d{2}))$/,
  );
  if (!match) return false;

  const [
    ,
    yearText,
    monthText,
    dayText,
    hourText,
    minuteText,
    secondText,
    zone,
    zoneHourText,
    zoneMinuteText,
  ] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();

  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > daysInMonth ||
    hour > 23 ||
    minute > 59 ||
    second > 59
  ) {
    return false;
  }

  if (zone !== "Z") {
    const zoneHour = Number(zoneHourText);
    const zoneMinute = Number(zoneMinuteText);
    if (
      zoneHour > 14 ||
      zoneMinute > 59 ||
      (zoneHour === 14 && zoneMinute !== 0)
    ) {
      return false;
    }
  }

  return !Number.isNaN(Date.parse(value));
}

function assertValidHostedUsagePeriod(
  period: HostedUsagePeriod,
  reservationCreatedAt: string,
): void {
  if (!isStrictIsoDateTime(reservationCreatedAt)) {
    throw new Error("Invalid hosted usage period");
  }

  if (period.plan === "basic") {
    if (
      period.periodKey !== BASIC_USAGE_PERIOD_KEY ||
      period.hostedPackLimit !== ENTITLEMENTS.BASIC_HOSTED_PACK_LIMIT
    ) {
      throw new Error("Invalid hosted usage period");
    }
    return;
  }

  const canonicalPeriodKey = isStrictIsoDateTime(period.startsAt)
    ? `pro:${new Date(period.startsAt).toISOString()}`
    : null;
  const reservationTime = Date.parse(reservationCreatedAt);
  const startsAt = Date.parse(period.startsAt);
  const endsAt = Date.parse(period.endsAt);
  const expectedSliceDuration =
    ENTITLEMENTS.PRO_ENTITLEMENT_DAYS_MONTHLY * 24 * 60 * 60 * 1000;
  if (
    period.hostedPackLimit !== ENTITLEMENTS.PRO_HOSTED_PACK_LIMIT ||
    !isStrictIsoDateTime(period.endsAt) ||
    period.periodKey !== canonicalPeriodKey ||
    Number.isNaN(startsAt) ||
    Number.isNaN(endsAt) ||
    startsAt >= endsAt ||
    endsAt - startsAt !== expectedSliceDuration ||
    reservationTime < startsAt ||
    reservationTime >= endsAt
  ) {
    throw new Error("Invalid hosted usage period");
  }
}

export function validateCreditAdjustment(adjustment: CreditAdjustment) {
  const errors: string[] = [];
  if (!adjustment.actorId.trim()) {
    errors.push("Credit adjustment actor is required");
  }
  if (!adjustment.reason.trim()) {
    errors.push("Credit adjustment reason is required");
  }
  if (!Number.isInteger(adjustment.amount) || adjustment.amount === 0) {
    errors.push("Credit adjustment amount must be a non-zero integer");
  }
  if (!isStrictIsoDateTime(adjustment.timestamp)) {
    errors.push("Credit adjustment timestamp must be an ISO date-time");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
