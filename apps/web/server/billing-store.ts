import type { SupabaseClient } from "@supabase/supabase-js";
import type { NormalizedPaymentStatus } from "./midtrans";

export interface PaymentRecord {
  id: string;
  userId: string;
  merchantOrderId: string;
  midtransTransactionId: string | null;
  productId: "pro_30" | "pro_90";
  durationDays: number;
  amountIdr: number;
  status: NormalizedPaymentStatus;
  rawStatusCode: string | null;
  settledAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EntitlementRecord {
  id: string;
  userId: string;
  plan: "pro";
  status: "active" | "expired" | "pending" | "revoked";
  startsAt: string;
  endsAt: string;
  hostedPackLimit: number;
  sourcePaymentId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BillingSummary {
  userId: string;
  plan: "basic" | "pro";
  activeEntitlement: EntitlementRecord | null;
  isPro: boolean;
  isAdmin?: boolean;
  daysRemaining: number;
  payments: PaymentRecord[];
}

export class BillingStoreError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "BillingStoreError";
  }
}

export interface BillingStore {
  createPayment(payment: {
    id?: string;
    userId: string;
    merchantOrderId: string;
    productId: "pro_30" | "pro_90";
    durationDays: number;
    amountIdr: number;
  }): Promise<PaymentRecord>;

  getPaymentByOrderId(merchantOrderId: string): Promise<PaymentRecord | null>;

  updatePayment(
    merchantOrderId: string,
    update: {
      status: NormalizedPaymentStatus;
      midtransTransactionId?: string;
      rawStatusCode?: string;
      settledAt?: string;
    },
  ): Promise<PaymentRecord>;

  getActiveEntitlement(userId: string): Promise<EntitlementRecord | null>;

  grantOrExtendEntitlement(grant: {
    userId: string;
    durationDays: number;
    sourcePaymentId: string;
    hostedPackLimit?: number;
  }): Promise<EntitlementRecord>;

  getBillingSummary(userId: string): Promise<BillingSummary>;
}

export class MemoryBillingStore implements BillingStore {
  payments: PaymentRecord[] = [];
  entitlements: EntitlementRecord[] = [];

  async createPayment(input: {
    id?: string;
    userId: string;
    merchantOrderId: string;
    productId: "pro_30" | "pro_90";
    durationDays: number;
    amountIdr: number;
  }): Promise<PaymentRecord> {
    const now = new Date().toISOString();
    const payment: PaymentRecord = {
      id: input.id || crypto.randomUUID(),
      userId: input.userId,
      merchantOrderId: input.merchantOrderId,
      midtransTransactionId: null,
      productId: input.productId,
      durationDays: input.durationDays,
      amountIdr: input.amountIdr,
      status: "pending",
      rawStatusCode: null,
      settledAt: null,
      createdAt: now,
      updatedAt: now,
    };
    this.payments.push(payment);
    return payment;
  }

  async getPaymentByOrderId(merchantOrderId: string): Promise<PaymentRecord | null> {
    return this.payments.find((p) => p.merchantOrderId === merchantOrderId) || null;
  }

  async updatePayment(
    merchantOrderId: string,
    update: {
      status: NormalizedPaymentStatus;
      midtransTransactionId?: string;
      rawStatusCode?: string;
      settledAt?: string;
    },
  ): Promise<PaymentRecord> {
    const payment = await this.getPaymentByOrderId(merchantOrderId);
    if (!payment) {
      throw new BillingStoreError("PAYMENT_NOT_FOUND", "Pesanan pembayaran tidak ditemukan.");
    }

    const now = new Date().toISOString();
    payment.status = update.status;
    if (update.midtransTransactionId) payment.midtransTransactionId = update.midtransTransactionId;
    if (update.rawStatusCode) payment.rawStatusCode = update.rawStatusCode;
    if (update.settledAt) payment.settledAt = update.settledAt;
    payment.updatedAt = now;

    return payment;
  }

  async getActiveEntitlement(userId: string): Promise<EntitlementRecord | null> {
    const now = new Date().getTime();
    return (
      this.entitlements.find(
        (e) =>
          e.userId === userId &&
          e.status === "active" &&
          new Date(e.endsAt).getTime() > now,
      ) || null
    );
  }

  async grantOrExtendEntitlement(grant: {
    userId: string;
    durationDays: number;
    sourcePaymentId: string;
    hostedPackLimit?: number;
  }): Promise<EntitlementRecord> {
    const now = new Date();
    const existing = await this.getActiveEntitlement(grant.userId);
    const addedMillis = grant.durationDays * 24 * 60 * 60 * 1000;
    const packLimit = grant.hostedPackLimit ?? (grant.durationDays >= 90 ? 90 : 30);

    if (existing) {
      // Extend from current endsAt
      const currentEnds = new Date(existing.endsAt).getTime();
      const newEnds = new Date(currentEnds + addedMillis).toISOString();
      existing.endsAt = newEnds;
      existing.hostedPackLimit += packLimit;
      existing.updatedAt = now.toISOString();
      return existing;
    }

    // Create new active entitlement
    const startsAt = now.toISOString();
    const endsAt = new Date(now.getTime() + addedMillis).toISOString();
    const entitlement: EntitlementRecord = {
      id: crypto.randomUUID(),
      userId: grant.userId,
      plan: "pro",
      status: "active",
      startsAt,
      endsAt,
      hostedPackLimit: packLimit,
      sourcePaymentId: grant.sourcePaymentId,
      createdAt: startsAt,
      updatedAt: startsAt,
    };

    this.entitlements.push(entitlement);
    return entitlement;
  }

  async getBillingSummary(userId: string): Promise<BillingSummary> {
    const active = await this.getActiveEntitlement(userId);
    const userPayments = this.payments
      .filter((p) => p.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    let daysRemaining = 0;
    if (active) {
      const diff = new Date(active.endsAt).getTime() - Date.now();
      daysRemaining = Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
    }

    return {
      userId,
      plan: active ? "pro" : "basic",
      activeEntitlement: active,
      isPro: !!active,
      daysRemaining,
      payments: userPayments,
    };
  }
}

export class SupabaseBillingStore implements BillingStore {
  constructor(private readonly client: SupabaseClient) {}

  async createPayment(input: {
    id?: string;
    userId: string;
    merchantOrderId: string;
    productId: "pro_30" | "pro_90";
    durationDays: number;
    amountIdr: number;
  }): Promise<PaymentRecord> {
    const { data, error } = await this.client
      .from("payments")
      .insert({
        ...(input.id ? { id: input.id } : {}),
        user_id: input.userId,
        merchant_order_id: input.merchantOrderId,
        product_id: input.productId,
        duration_days: input.durationDays,
        amount_idr: input.amountIdr,
        status: "pending",
      })
      .select()
      .single();

    if (error || !data) {
      throw new BillingStoreError("DB_ERROR", error?.message || "Gagal membuat pesanan pembayaran.");
    }

    return mapPaymentRecord(data);
  }

  async getPaymentByOrderId(merchantOrderId: string): Promise<PaymentRecord | null> {
    const { data, error } = await this.client
      .from("payments")
      .select("*")
      .eq("merchant_order_id", merchantOrderId)
      .maybeSingle();

    if (error || !data) return null;
    return mapPaymentRecord(data);
  }

  async updatePayment(
    merchantOrderId: string,
    update: {
      status: NormalizedPaymentStatus;
      midtransTransactionId?: string;
      rawStatusCode?: string;
      settledAt?: string;
    },
  ): Promise<PaymentRecord> {
    const patch: Record<string, unknown> = {
      status: update.status,
      updated_at: new Date().toISOString(),
    };
    if (update.midtransTransactionId) patch.midtrans_transaction_id = update.midtransTransactionId;
    if (update.rawStatusCode) patch.raw_status_code = update.rawStatusCode;
    if (update.settledAt) patch.settled_at = update.settledAt;

    const { data, error } = await this.client
      .from("payments")
      .update(patch)
      .eq("merchant_order_id", merchantOrderId)
      .select()
      .single();

    if (error || !data) {
      throw new BillingStoreError("DB_ERROR", error?.message || "Gagal memperbarui pesanan pembayaran.");
    }

    return mapPaymentRecord(data);
  }

  async getActiveEntitlement(userId: string): Promise<EntitlementRecord | null> {
    const nowIso = new Date().toISOString();
    const { data, error } = await this.client
      .from("entitlements")
      .select("*")
      .eq("user_id", userId)
      .eq("status", "active")
      .gt("ends_at", nowIso)
      .order("ends_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;
    return mapEntitlementRecord(data);
  }

  async grantOrExtendEntitlement(grant: {
    userId: string;
    durationDays: number;
    sourcePaymentId: string;
    hostedPackLimit?: number;
  }): Promise<EntitlementRecord> {
    const active = await this.getActiveEntitlement(grant.userId);
    const now = new Date();
    const addedMillis = grant.durationDays * 24 * 60 * 60 * 1000;
    const packLimit = grant.hostedPackLimit ?? (grant.durationDays >= 90 ? 90 : 30);

    if (active) {
      const currentEnds = new Date(active.endsAt).getTime();
      const newEnds = new Date(currentEnds + addedMillis).toISOString();

      const { data, error } = await this.client
        .from("entitlements")
        .update({
          ends_at: newEnds,
          hosted_pack_limit: active.hostedPackLimit + packLimit,
          updated_at: now.toISOString(),
        })
        .eq("id", active.id)
        .select()
        .single();

      if (error || !data) {
        throw new BillingStoreError("DB_ERROR", error?.message || "Gagal memperpanjang masa aktif Pro.");
      }
      return mapEntitlementRecord(data);
    }

    const startsAt = now.toISOString();
    const endsAt = new Date(now.getTime() + addedMillis).toISOString();

    const { data, error } = await this.client
      .from("entitlements")
      .insert({
        user_id: grant.userId,
        plan: "pro",
        status: "active",
        starts_at: startsAt,
        ends_at: endsAt,
        hosted_pack_limit: packLimit,
        source_payment_id: grant.sourcePaymentId,
      })
      .select()
      .single();

    if (error || !data) {
      throw new BillingStoreError("DB_ERROR", error?.message || "Gagal mengaktifkan paket Pro.");
    }
    return mapEntitlementRecord(data);
  }

  async getBillingSummary(userId: string): Promise<BillingSummary> {
    const active = await this.getActiveEntitlement(userId);

    const { data: paymentsData } = await this.client
      .from("payments")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    const payments = (paymentsData || []).map(mapPaymentRecord);

    let daysRemaining = 0;
    if (active) {
      const diff = new Date(active.endsAt).getTime() - Date.now();
      daysRemaining = Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
    }

    return {
      userId,
      plan: active ? "pro" : "basic",
      activeEntitlement: active,
      isPro: !!active,
      daysRemaining,
      payments,
    };
  }
}

function mapPaymentRecord(row: Record<string, unknown>): PaymentRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    merchantOrderId: String(row.merchant_order_id),
    midtransTransactionId: row.midtrans_transaction_id ? String(row.midtrans_transaction_id) : null,
    productId: row.product_id as "pro_30" | "pro_90",
    durationDays: Number(row.duration_days),
    amountIdr: Number(row.amount_idr),
    status: row.status as NormalizedPaymentStatus,
    rawStatusCode: row.raw_status_code ? String(row.raw_status_code) : null,
    settledAt: row.settled_at ? String(row.settled_at) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapEntitlementRecord(row: Record<string, unknown>): EntitlementRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    plan: "pro",
    status: row.status as "active" | "expired" | "pending" | "revoked",
    startsAt: String(row.starts_at),
    endsAt: String(row.ends_at),
    hostedPackLimit: Number(row.hosted_pack_limit),
    sourcePaymentId: row.source_payment_id ? String(row.source_payment_id) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}
