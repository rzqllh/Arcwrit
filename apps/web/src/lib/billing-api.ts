import { apiErrorSchema } from "@rangkai/shared";

export interface PaymentItem {
  id: string;
  merchantOrderId: string;
  productId: "pro_30" | "pro_90";
  durationDays: number;
  amountIdr: number;
  status: "settled" | "pending" | "failed" | "expired" | "cancelled";
  settledAt: string | null;
  createdAt: string;
}

export interface EntitlementItem {
  id: string;
  plan: "pro";
  status: "active" | "expired" | "pending" | "revoked";
  startsAt: string;
  endsAt: string;
  hostedPackLimit: number;
}

export interface BillingSummary {
  userId: string;
  plan: "basic" | "pro";
  activeEntitlement: EntitlementItem | null;
  isPro: boolean;
  isAdmin?: boolean;
  daysRemaining: number;
  payments: PaymentItem[];
}

export interface CheckoutResult {
  orderId: string;
  amountIdr: number;
  token: string;
  redirectUrl: string;
}

export class BillingApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
    readonly requestId?: string,
  ) {
    super(message);
    this.name = "BillingApiError";
  }
}

export interface BillingApi {
  getStatus(): Promise<BillingSummary>;
  createCheckout(productId: "pro_30" | "pro_90"): Promise<CheckoutResult>;
}

export function createBillingApi(
  accessToken: string,
  request: typeof fetch = fetch,
): BillingApi {
  async function call<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await request(`/api/v1/billing${path}`, {
      ...init,
      headers: {
        authorization: `Bearer ${accessToken}`,
        ...(init?.body ? { "content-type": "application/json" } : {}),
        ...init?.headers,
      },
    });

    const payload = (await response.json().catch(() => null)) as {
      error?: { code: string; message: string; requestId?: string };
    } | null;

    if (!response.ok) {
      const parsed = apiErrorSchema.safeParse(payload);
      if (parsed.success) {
        throw new BillingApiError(
          parsed.data.error.code,
          parsed.data.error.message,
          response.status,
          parsed.data.error.requestId,
        );
      }
      throw new BillingApiError(
        "UNEXPECTED_RESPONSE",
        "Respons server billing tidak dapat dibaca.",
        response.status,
      );
    }

    return payload as T;
  }

  return {
    async getStatus() {
      const res = await call<{ summary: BillingSummary }>("/status");
      return res.summary;
    },

    async createCheckout(productId: "pro_30" | "pro_90") {
      return await call<CheckoutResult>("/checkout", {
        method: "POST",
        body: JSON.stringify({ productId }),
      });
    },
  };
}
