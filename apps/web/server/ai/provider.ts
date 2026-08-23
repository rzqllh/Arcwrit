import type { z } from "zod";

// ---------------------------------------------------------------------------
// Input / Output types
// ---------------------------------------------------------------------------

export interface StructuredGenerationInput<T> {
  modelAlias: "fast" | "balanced" | "deep";
  systemPrompt: string;
  userPrompt: string;
  responseSchema: z.ZodType<T, z.ZodTypeDef, any>;
  temperature?: number;
  maxTokens?: number;
}

// ---------------------------------------------------------------------------
// Core interface
// ---------------------------------------------------------------------------

export interface PlanningProvider {
  generateStructured<T>(input: StructuredGenerationInput<T>): Promise<T>;
}

// ---------------------------------------------------------------------------
// Error
// ---------------------------------------------------------------------------

export type PlanningProviderErrorCode =
  | "MALFORMED_RESPONSE"
  | "INVALID_RESPONSE"
  | "TIMEOUT"
  | "PROVIDER_UNAVAILABLE"
  | "REPAIR_FAILED";

export class PlanningProviderError extends Error {
  readonly code: PlanningProviderErrorCode;

  constructor(code: PlanningProviderErrorCode, message: string) {
    super(message);
    this.name = "PlanningProviderError";
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// MockPlanningProvider — for unit tests and local dev
// ---------------------------------------------------------------------------

/**
 * Deterministic test double. Validates the fixed response against the
 * caller's schema — throws PlanningProviderError("INVALID_RESPONSE") on
 * schema mismatch, or the injected error if provided.
 */
export class MockPlanningProvider implements PlanningProvider {
  constructor(
    private readonly fixedResponse: unknown,
    private readonly fixedError?: PlanningProviderError,
  ) {}

  async generateStructured<T>(
    input: StructuredGenerationInput<T>,
  ): Promise<T> {
    if (this.fixedError) throw this.fixedError;

    const result = input.responseSchema.safeParse(this.fixedResponse);
    if (!result.success) {
      throw new PlanningProviderError(
        "INVALID_RESPONSE",
        `Mock response failed schema validation: ${result.error.message}`,
      );
    }
    return result.data;
  }
}
