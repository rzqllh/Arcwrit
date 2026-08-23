import type { SupabaseClient } from "@supabase/supabase-js";
import {
  BASIC_USAGE_PERIOD_KEY,
  ENTITLEMENTS,
  type EntitlementPlan,
  type FundingSource,
  type UsageKind,
  type UsageStatus,
} from "@rangkai/shared";

export interface UsageRecord {
  id: string;
  userId: string;
  projectId: string | null;
  planningSessionId: string | null;
  periodKey: string;
  kind: UsageKind;
  status: UsageStatus;
  amount: number;
  fundingSource: FundingSource;
  idempotencyKey: string;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface ReserveUsageInput {
  userId: string;
  projectId?: string | null;
  planningSessionId?: string | null;
  periodKey?: string;
  kind: UsageKind;
  fundingSource?: FundingSource;
  amount?: number;
  idempotencyKey: string;
  metadata?: Record<string, unknown>;
}

export interface UsageSummary {
  userId: string;
  plan: EntitlementPlan;
  lifetimeBasicPacksUsed: number;
  lifetimeBasicPacksRemaining: number;
  hostedPackLimit: number;
  canGeneratePack: boolean;
}

export class UsageStoreError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "UsageStoreError";
  }
}

export interface UsageStore {
  getUsageSummary(userId: string): Promise<UsageSummary>;
  reserveUsage(input: ReserveUsageInput): Promise<UsageRecord>;
  commitUsage(idempotencyKey: string): Promise<UsageRecord | null>;
  releaseUsage(idempotencyKey: string): Promise<UsageRecord | null>;
  getByIdempotencyKey(idempotencyKey: string): Promise<UsageRecord | null>;
  listUserUsage(userId: string): Promise<UsageRecord[]>;
}

export class MemoryUsageStore implements UsageStore {
  private records: Map<string, UsageRecord> = new Map();

  async getUsageSummary(userId: string): Promise<UsageSummary> {
    const userRecords = Array.from(this.records.values()).filter(
      (r) => r.userId === userId && r.kind === "pack" && r.fundingSource === "hosted",
    );

    const heldOrCommitted = userRecords
      .filter((r) => r.status === "reserved" || r.status === "committed")
      .reduce((sum, r) => sum + r.amount, 0);

    const limit = ENTITLEMENTS.BASIC_HOSTED_PACK_LIMIT;
    const remaining = Math.max(0, limit - heldOrCommitted);

    return {
      userId,
      plan: "basic",
      lifetimeBasicPacksUsed: heldOrCommitted,
      lifetimeBasicPacksRemaining: remaining,
      hostedPackLimit: limit,
      canGeneratePack: remaining > 0,
    };
  }

  async reserveUsage(input: ReserveUsageInput): Promise<UsageRecord> {
    const existing = Array.from(this.records.values()).find(
      (r) => r.idempotencyKey === input.idempotencyKey,
    );

    if (existing) {
      if (existing.userId !== input.userId) {
        throw new UsageStoreError(
          "IDEMPOTENCY_CONFLICT",
          "Idempotency key sudah digunakan oleh user lain.",
        );
      }
      return existing;
    }

    const fundingSource = input.fundingSource || "hosted";
    const amount = fundingSource === "byok" ? 0 : input.amount ?? 1;
    const periodKey = input.periodKey || BASIC_USAGE_PERIOD_KEY;

    if (fundingSource === "hosted" && amount > 0) {
      const summary = await this.getUsageSummary(input.userId);
      if (summary.lifetimeBasicPacksRemaining < amount) {
        throw new UsageStoreError(
          "INSUFFICIENT_CREDITS",
          "Kuota Build Pack gratis (5/5) Anda telah habis.",
        );
      }
    }

    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const record: UsageRecord = {
      id,
      userId: input.userId,
      projectId: input.projectId ?? null,
      planningSessionId: input.planningSessionId ?? null,
      periodKey,
      kind: input.kind,
      status: "reserved",
      amount,
      fundingSource,
      idempotencyKey: input.idempotencyKey,
      metadata: input.metadata || {},
      createdAt: now,
      updatedAt: now,
    };

    this.records.set(id, record);
    return record;
  }

  async commitUsage(idempotencyKey: string): Promise<UsageRecord | null> {
    const existing = Array.from(this.records.values()).find(
      (r) => r.idempotencyKey === idempotencyKey,
    );
    if (!existing) return null;

    const updated: UsageRecord = {
      ...existing,
      status: "committed",
      updatedAt: new Date().toISOString(),
    };
    this.records.set(existing.id, updated);
    return updated;
  }

  async releaseUsage(idempotencyKey: string): Promise<UsageRecord | null> {
    const existing = Array.from(this.records.values()).find(
      (r) => r.idempotencyKey === idempotencyKey,
    );
    if (!existing) return null;

    const updated: UsageRecord = {
      ...existing,
      status: "released",
      updatedAt: new Date().toISOString(),
    };
    this.records.set(existing.id, updated);
    return updated;
  }

  async getByIdempotencyKey(idempotencyKey: string): Promise<UsageRecord | null> {
    return (
      Array.from(this.records.values()).find(
        (r) => r.idempotencyKey === idempotencyKey,
      ) || null
    );
  }

  async listUserUsage(userId: string): Promise<UsageRecord[]> {
    return Array.from(this.records.values()).filter((r) => r.userId === userId);
  }
}

export class SupabaseUsageStore implements UsageStore {
  constructor(private readonly supabase: SupabaseClient) {}

  async getUsageSummary(userId: string): Promise<UsageSummary> {
    const { data, error } = await this.supabase
      .from("usage_ledger")
      .select("amount, status, kind, metadata")
      .eq("user_id", userId)
      .eq("kind", "pack")
      .in("status", ["reserved", "committed"]);

    if (error) {
      throw new UsageStoreError(
        "QUERY_FAILED",
        `Gagal membaca kuota usage: ${error.message}`,
      );
    }

    const heldOrCommitted = (data || []).reduce(
      (sum, row) => sum + (Number(row.amount) || 0),
      0,
    );

    const limit = ENTITLEMENTS.BASIC_HOSTED_PACK_LIMIT;
    const remaining = Math.max(0, limit - heldOrCommitted);

    return {
      userId,
      plan: "basic",
      lifetimeBasicPacksUsed: heldOrCommitted,
      lifetimeBasicPacksRemaining: remaining,
      hostedPackLimit: limit,
      canGeneratePack: remaining > 0,
    };
  }

  async reserveUsage(input: ReserveUsageInput): Promise<UsageRecord> {
    // 1. Check idempotency
    const existing = await this.getByIdempotencyKey(input.idempotencyKey);
    if (existing) {
      if (existing.userId !== input.userId) {
        throw new UsageStoreError(
          "IDEMPOTENCY_CONFLICT",
          "Idempotency key sudah digunakan oleh user lain.",
        );
      }
      return existing;
    }

    const fundingSource = input.fundingSource || "hosted";
    const amount = fundingSource === "byok" ? 0 : input.amount ?? 1;
    const periodKey = input.periodKey || BASIC_USAGE_PERIOD_KEY;

    // 2. Check quota if hosted
    if (fundingSource === "hosted" && amount > 0) {
      const summary = await this.getUsageSummary(input.userId);
      if (summary.lifetimeBasicPacksRemaining < amount) {
        throw new UsageStoreError(
          "INSUFFICIENT_CREDITS",
          "Kuota Build Pack gratis (5/5) Anda telah habis.",
        );
      }
    }

    // 3. Insert record
    const { data, error } = await this.supabase
      .from("usage_ledger")
      .insert({
        user_id: input.userId,
        project_id: input.projectId || null,
        planning_session_id: input.planningSessionId || null,
        period_key: periodKey,
        kind: input.kind,
        status: "reserved",
        amount,
        idempotency_key: input.idempotencyKey,
        metadata: {
          ...input.metadata,
          funding_source: fundingSource,
        },
      })
      .select("*")
      .single();

    if (error) {
      // Handle concurrent idempotency race condition
      if (error.code === "23505") {
        const retry = await this.getByIdempotencyKey(input.idempotencyKey);
        if (retry) return retry;
      }
      throw new UsageStoreError(
        "RESERVATION_FAILED",
        `Gagal memesan kuota usage: ${error.message}`,
      );
    }

    return this.mapRowToRecord(data);
  }

  async commitUsage(idempotencyKey: string): Promise<UsageRecord | null> {
    const { data, error } = await this.supabase
      .from("usage_ledger")
      .update({
        status: "committed",
        updated_at: new Date().toISOString(),
      })
      .eq("idempotency_key", idempotencyKey)
      .select("*")
      .maybeSingle();

    if (error) {
      throw new UsageStoreError(
        "COMMIT_FAILED",
        `Gagal mengonfirmasi usage: ${error.message}`,
      );
    }

    return data ? this.mapRowToRecord(data) : null;
  }

  async releaseUsage(idempotencyKey: string): Promise<UsageRecord | null> {
    const { data, error } = await this.supabase
      .from("usage_ledger")
      .update({
        status: "released",
        updated_at: new Date().toISOString(),
      })
      .eq("idempotency_key", idempotencyKey)
      .select("*")
      .maybeSingle();

    if (error) {
      throw new UsageStoreError(
        "RELEASE_FAILED",
        `Gagal merilis kuota usage: ${error.message}`,
      );
    }

    return data ? this.mapRowToRecord(data) : null;
  }

  async getByIdempotencyKey(idempotencyKey: string): Promise<UsageRecord | null> {
    const { data, error } = await this.supabase
      .from("usage_ledger")
      .select("*")
      .eq("idempotency_key", idempotencyKey)
      .maybeSingle();

    if (error) {
      throw new UsageStoreError(
        "QUERY_FAILED",
        `Gagal memeriksa idempotency key: ${error.message}`,
      );
    }

    return data ? this.mapRowToRecord(data) : null;
  }

  async listUserUsage(userId: string): Promise<UsageRecord[]> {
    const { data, error } = await this.supabase
      .from("usage_ledger")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      throw new UsageStoreError(
        "QUERY_FAILED",
        `Gagal mengambil daftar usage: ${error.message}`,
      );
    }

    return (data || []).map((row) => this.mapRowToRecord(row));
  }

  private mapRowToRecord(row: Record<string, unknown>): UsageRecord {
    const meta = (row.metadata as Record<string, unknown>) || {};
    const fundingSource = (meta.funding_source as FundingSource) || "hosted";

    return {
      id: String(row.id),
      userId: String(row.user_id),
      projectId: row.project_id ? String(row.project_id) : null,
      planningSessionId: row.planning_session_id
        ? String(row.planning_session_id)
        : null,
      periodKey: String(row.period_key),
      kind: row.kind as UsageKind,
      status: row.status as UsageStatus,
      amount: Number(row.amount) || 0,
      fundingSource,
      idempotencyKey: String(row.idempotency_key),
      metadata: meta,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  }
}
