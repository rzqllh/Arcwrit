import {
  GoogleGenerativeAI,
  type GenerationConfig,
} from "@google/generative-ai";
import type { z } from "zod";

import {
  PlanningProviderError,
  type PlanningProvider,
  type StructuredGenerationInput,
} from "./provider";

// ---------------------------------------------------------------------------
// Capability routing
// Design spec (Section 11):
//   fast     → gemini-2.5-flash  (1024 tokens, classification)
//   balanced → gemini-2.5-flash  (4096 tokens, normalization + patch)
//   deep     → gemini-2.5-pro    (8192 tokens, contradiction + review)
// ---------------------------------------------------------------------------

const MODEL_ROUTING: Record<
  "fast" | "balanced" | "deep",
  { model: string; maxOutputTokens: number; temperature: number }
> = {
  fast: { model: "gemini-2.5-flash", maxOutputTokens: 1024, temperature: 0.1 },
  balanced: {
    model: "gemini-2.5-flash",
    maxOutputTokens: 4096,
    temperature: 0.2,
  },
  deep: { model: "gemini-2.5-pro", maxOutputTokens: 8192, temperature: 0.15 },
};

/**
 * Performs a real, intentionally tiny Gemini request so BYOK validation proves
 * the key can actually authenticate and reach the configured model.
 */
export async function validateGeminiApiKey(apiKey: string): Promise<void> {
  const cleanKey = apiKey.trim();
  if (cleanKey.length < 8) {
    throw new PlanningProviderError(
      "PROVIDER_UNAVAILABLE",
      "Kunci API Gemini tidak valid atau terlalu pendek.",
    );
  }

  const client = new GoogleGenerativeAI(cleanKey);
  const model = client.getGenerativeModel({
    model: MODEL_ROUTING.fast.model,
    generationConfig: {
      maxOutputTokens: 8,
      temperature: 0,
    },
  });

  try {
    await model.generateContent("Reply with OK only.");
  } catch (err) {
    throw new PlanningProviderError(
      "PROVIDER_UNAVAILABLE",
      `Gemini API key tidak dapat digunakan: ${
        err instanceof Error ? err.message : String(err)
      }`,
    );
  }
}

// ---------------------------------------------------------------------------
// GeminiPlanningProvider
// ---------------------------------------------------------------------------

export class GeminiPlanningProvider implements PlanningProvider {
  private readonly client: GoogleGenerativeAI;

  constructor(apiKey: string) {
    this.client = new GoogleGenerativeAI(apiKey);
  }

  async generateStructured<T>(
    input: StructuredGenerationInput<T>,
  ): Promise<T> {
    const route = MODEL_ROUTING[input.modelAlias];
    const config: GenerationConfig = {
      responseMimeType: "application/json",
      maxOutputTokens: input.maxTokens ?? route.maxOutputTokens,
      temperature: input.temperature ?? route.temperature,
    };

    const model = this.client.getGenerativeModel({
      model: route.model,
      generationConfig: config,
      systemInstruction: input.systemPrompt,
    });

    // --- First attempt ---
    let rawText: string;
    try {
      const response = await model.generateContent(input.userPrompt);
      rawText = response.response.text();
    } catch (err) {
      throw new PlanningProviderError(
        "PROVIDER_UNAVAILABLE",
        `Gemini API error: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    const firstParsed = tryParseAndValidate(rawText, input.responseSchema);
    if (firstParsed.ok) return firstParsed.data;

    // --- One repair attempt (Section 12 of design spec) ---
    const repairPrompt = buildRepairPrompt(rawText, firstParsed.error);
    let repairText: string;
    try {
      const repairResponse = await model.generateContent(repairPrompt);
      repairText = repairResponse.response.text();
    } catch {
      throw new PlanningProviderError(
        "REPAIR_FAILED",
        `Gemini repair call failed. Original error: ${firstParsed.error}`,
      );
    }

    const repairParsed = tryParseAndValidate(repairText, input.responseSchema);
    if (repairParsed.ok) return repairParsed.data;

    throw new PlanningProviderError(
      "MALFORMED_RESPONSE",
      `Model output failed schema validation after repair. Errors: ${repairParsed.error}`,
    );
  }
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

type ParseResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function tryParseAndValidate<T>(
  raw: string,
  schema: z.ZodType<T, z.ZodTypeDef, any>,
): ParseResult<T> {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return {
      ok: false,
      error: `Response is not valid JSON. Raw: ${raw.slice(0, 200)}`,
    };
  }

  const result = schema.safeParse(json);
  if (result.success) return { ok: true, data: result.data };

  return {
    ok: false,
    error: result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; "),
  };
}

function buildRepairPrompt(originalOutput: string, validationError: string): string {
  return [
    "The previous JSON response was invalid. Please produce a corrected JSON response only.",
    "",
    "Validation errors:",
    validationError,
    "",
    "Original (invalid) output:",
    originalOutput.slice(0, 500),
    "",
    "Return ONLY the corrected JSON with no prose, no markdown fences, no commentary.",
  ].join("\n");
}
