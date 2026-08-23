import { describe, expect, it } from "vitest";
import { apiErrorSchema } from "../schema/api";

const validError = {
  error: {
    code: "PROJECT_LIMIT_REACHED",
    message: "Akun Basic dapat menyimpan maksimal 3 project aktif.",
    requestId: "req_123",
    details: {
      activeProjects: 3,
    },
  },
};

describe("API error envelope", () => {
  it("validates the stable error shape with structured details", () => {
    expect(apiErrorSchema.safeParse(validError).success).toBe(true);
  });

  it("rejects unknown fields at the envelope and error levels", () => {
    expect(
      apiErrorSchema.safeParse({
        ...validError,
        status: 409,
      }).success,
    ).toBe(false);
    expect(
      apiErrorSchema.safeParse({
        error: {
          ...validError.error,
          stack: "must not be exposed",
        },
      }).success,
    ).toBe(false);
  });

  it("rejects empty stable identifiers and messages", () => {
    expect(
      apiErrorSchema.safeParse({
        error: {
          code: "",
          message: "",
          requestId: "",
        },
      }).success,
    ).toBe(false);
  });
});
