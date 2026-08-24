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
  fast: { model: "gemini-3.5-flash-lite", maxOutputTokens: 1024, temperature: 0.1 },
  balanced: {
    model: "gemini-3.5-flash-lite",
    maxOutputTokens: 4096,
    temperature: 0.2,
  },
  deep: { model: "gemini-3.5-flash-lite", maxOutputTokens: 8192, temperature: 0.15 },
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
      `Gemini API key tidak dapat digunakan: ${err instanceof Error ? err.message : String(err)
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

  private async callWithTimeoutAndFallback(
    preferredModel: string,
    config: GenerationConfig,
    systemInstruction: string,
    prompt: string,
  ): Promise<string> {
    const candidateModels = [
      preferredModel,
      "gemini-3.5-flash-lite",
      "gemini-3.6-flash",
      "gemini-3.1-flash-lite",
    ].filter((v, i, a) => a.indexOf(v) === i);

    let lastError: Error | null = null;

    for (const candidate of candidateModels) {
      try {
        const model = this.client.getGenerativeModel({
          model: candidate,
          generationConfig: config,
          systemInstruction,
        });

        const timeoutPromise = new Promise<never>((_, reject) => {
          const timer = setTimeout(() => {
            reject(
              new Error(
                `Koneksi ke Gemini API timeout setelah 60 detik (model: ${candidate}).`,
              ),
            );
          }, 60000);
          // Let node timer not keep process alive
          if (typeof timer === "object" && "unref" in timer) {
            (timer as { unref: () => void }).unref();
          }
        });

        const response = await Promise.race([
          model.generateContent(prompt),
          timeoutPromise,
        ]);

        return response.response.text();
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        const msg = lastError.message.toLowerCase();
        // If the model was not found / 404, try next candidate model in list
        if (
          msg.includes("not found") ||
          msg.includes("404") ||
          msg.includes("is not supported") ||
          msg.includes("unsupported model")
        ) {
          continue;
        }
        throw lastError;
      }
    }

    throw (
      lastError ??
      new Error("Semua kandidat model Gemini gagal dihubungi.")
    );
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

    // --- First attempt ---
    let rawText: string;
    try {
      rawText = await this.callWithTimeoutAndFallback(
        route.model,
        config,
        input.systemPrompt,
        input.userPrompt,
      );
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
      repairText = await this.callWithTimeoutAndFallback(
        route.model,
        config,
        input.systemPrompt,
        repairPrompt,
      );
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
