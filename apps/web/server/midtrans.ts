export interface MidtransWebhookPayload {
  order_id: string;
  status_code: string;
  gross_amount: string;
  signature_key: string;
  transaction_id?: string;
  transaction_status: string;
  fraud_status?: string;
  payment_type?: string;
  transaction_time?: string;
  settlement_time?: string;
}

export type NormalizedPaymentStatus =
  | "settled"
  | "pending"
  | "failed"
  | "expired"
  | "cancelled";

/**
 * Calculates SHA-512 signature matching Midtrans format:
 * SHA512(order_id + status_code + gross_amount + server_key)
 */
export async function calculateMidtransSignature(
  orderId: string,
  statusCode: string,
  grossAmount: string,
  serverKey: string,
): Promise<string> {
  const raw = `${orderId}${statusCode}${grossAmount}${serverKey}`;
  const encoder = new TextEncoder();
  const data = encoder.encode(raw);
  const hashBuffer = await crypto.subtle.digest("SHA-512", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Validates Midtrans webhook payload signature.
 */
export async function verifyMidtransWebhookSignature(
  payload: MidtransWebhookPayload,
  serverKey: string,
): Promise<boolean> {
  if (!payload.order_id || !payload.status_code || !payload.gross_amount || !payload.signature_key) {
    return false;
  }

  const expectedSignature = await calculateMidtransSignature(
    payload.order_id,
    payload.status_code,
    payload.gross_amount,
    serverKey,
  );

  return expectedSignature.toLowerCase() === payload.signature_key.toLowerCase();
}

/**
 * Normalizes Midtrans transaction_status into canonical application status.
 */
export function normalizeMidtransStatus(
  transactionStatus: string,
  fraudStatus?: string,
): NormalizedPaymentStatus {
  const status = transactionStatus.toLowerCase();
  const fraud = fraudStatus?.toLowerCase();

  if (status === "capture") {
    if (fraud === "challenge") return "pending";
    if (fraud === "accept") return "settled";
    return "failed";
  }

  if (status === "settlement") {
    return "settled";
  }

  if (status === "pending") {
    return "pending";
  }

  if (status === "deny") {
    return "failed";
  }

  if (status === "expire") {
    return "expired";
  }

  if (status === "cancel") {
    return "cancelled";
  }

  return "failed";
}

export interface CreateSnapTransactionOptions {
  orderId: string;
  amountIdr: number;
  customerEmail: string;
  customerName?: string;
  itemDescription: string;
  serverKey?: string;
  isProduction?: boolean;
}

export interface SnapTransactionResult {
  token: string;
  redirectUrl: string;
}

/**
 * Creates Midtrans Snap transaction token and redirect URL.
 */
export async function createSnapTransaction(
  options: CreateSnapTransactionOptions,
  fetchFn: typeof fetch = fetch,
): Promise<SnapTransactionResult> {
  const { orderId, amountIdr, customerEmail, customerName, itemDescription, serverKey, isProduction } = options;

  if (!serverKey || serverKey.startsWith("mock-")) {
    // Development/Test mock token
    return {
      token: `snap_token_${orderId}`,
      redirectUrl: `https://app.sandbox.midtrans.com/snap/v2/vtweb/snap_token_${orderId}`,
    };
  }

  const baseUrl = isProduction
    ? "https://app.midtrans.com/snap/v1/transactions"
    : "https://app.sandbox.midtrans.com/snap/v1/transactions";

  const authHeader = `Basic ${btoa(`${serverKey}:`)}`;

  const body = {
    transaction_details: {
      order_id: orderId,
      gross_amount: amountIdr,
    },
    item_details: [
      {
        id: orderId,
        price: amountIdr,
        quantity: 1,
        name: itemDescription.slice(0, 50),
      },
    ],
    customer_details: {
      email: customerEmail,
      first_name: customerName || "Pelanggan Rangkai",
    },
  };

  const response = await fetchFn(baseUrl, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json",
      authorization: authHeader,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(`Gagal membuat transaksi Midtrans: ${response.status} ${errorText}`);
  }

  const data = (await response.json()) as { token: string; redirect_url: string };
  return {
    token: data.token,
    redirectUrl: data.redirect_url,
  };
}
