import { describe, expect, it } from "vitest";
import {
  calculateMidtransSignature,
  normalizeMidtransStatus,
  verifyMidtransWebhookSignature,
} from "./midtrans";

describe("Midtrans Webhook & Signature Verification", () => {
  const SERVER_KEY = "SB-Mid-server-TEST_KEY_123";
  const ORDER_ID = "ORDER-RANGKAI-TEST-001";
  const STATUS_CODE = "200";
  const GROSS_AMOUNT = "149000.00";

  it("calculates valid SHA-512 signature", async () => {
    const signature = await calculateMidtransSignature(
      ORDER_ID,
      STATUS_CODE,
      GROSS_AMOUNT,
      SERVER_KEY,
    );
    expect(signature).toBeDefined();
    expect(signature.length).toBe(128); // 64 bytes in hex
  });

  it("verifies matching webhook signature", async () => {
    const signature = await calculateMidtransSignature(
      ORDER_ID,
      STATUS_CODE,
      GROSS_AMOUNT,
      SERVER_KEY,
    );

    const valid = await verifyMidtransWebhookSignature(
      {
        order_id: ORDER_ID,
        status_code: STATUS_CODE,
        gross_amount: GROSS_AMOUNT,
        signature_key: signature,
        transaction_status: "settlement",
      },
      SERVER_KEY,
    );

    expect(valid).toBe(true);
  });

  it("rejects tampered or mismatched webhook signature", async () => {
    const valid = await verifyMidtransWebhookSignature(
      {
        order_id: ORDER_ID,
        status_code: STATUS_CODE,
        gross_amount: GROSS_AMOUNT,
        signature_key: "invalid-tampered-signature-hex-code",
        transaction_status: "settlement",
      },
      SERVER_KEY,
    );

    expect(valid).toBe(false);
  });

  it("normalizes Midtrans transaction statuses accurately", () => {
    expect(normalizeMidtransStatus("settlement")).toBe("settled");
    expect(normalizeMidtransStatus("capture", "accept")).toBe("settled");
    expect(normalizeMidtransStatus("capture", "challenge")).toBe("pending");
    expect(normalizeMidtransStatus("capture", "deny")).toBe("failed");
    expect(normalizeMidtransStatus("pending")).toBe("pending");
    expect(normalizeMidtransStatus("deny")).toBe("failed");
    expect(normalizeMidtransStatus("expire")).toBe("expired");
    expect(normalizeMidtransStatus("cancel")).toBe("cancelled");
  });
});
