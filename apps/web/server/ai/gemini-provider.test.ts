import { describe, expect, it, vi } from "vitest";

import {
  ideaNormalizationOutputSchema,
  questionSelectionOutputSchema,
} from "@rangkai/shared";

import {
  MockPlanningProvider,
  PlanningProviderError,
  type PlanningProvider,
  type StructuredGenerationInput,
} from "./provider";
import { GeminiPlanningProvider } from "./gemini-provider";

// ---------------------------------------------------------------------------
// Mocking @google/generative-ai for GeminiPlanningProvider tests
// ---------------------------------------------------------------------------

const mockGenerateContent = vi.fn();

vi.mock("@google/generative-ai", () => {
  return {
    GoogleGenerativeAI: class {
      getGenerativeModel() {
        return {
          generateContent: mockGenerateContent,
        };
      }
    },
  };
});

// ---------------------------------------------------------------------------
// PlanningProvider interface contract
// ---------------------------------------------------------------------------

describe("PlanningProvider interface", () => {
  it("MockPlanningProvider returns fixed structured output validated by schema", async () => {
    const mockOutput = {
      normalizedTitle: "AI Code Reviewer",
      summary: "Automated code review tool for GitHub PRs",
      targetUser: "Software teams",
      primaryProblem: "Manual code review is slow and inconsistent",
      suggestedSubtype: "saas_web" as const,
      initialNodes: [],
      initialDependencies: [],
      firstQuestion: {
        id: "q_init",
        topic: "target_user",
        prompt: "Who is the primary user?",
        whyItMatters: "Determines feature scope",
        answerType: "text" as const,
        options: [],
        allowSkip: false,
      },
      readiness: {
        overall: 0.2,
        readyForGeneration: false,
        dimensions: [],
        criticalGaps: ["scope_boundary"],
        unresolvedCount: 5,
      },
    };

    const provider: PlanningProvider = new MockPlanningProvider(mockOutput);

    const result = await provider.generateStructured({
      modelAlias: "balanced",
      systemPrompt: "You are Rangkai planning engine.",
      userPrompt: "Normalize this idea: AI Code Reviewer for GitHub.",
      responseSchema: ideaNormalizationOutputSchema,
    });

    expect(result.normalizedTitle).toBe("AI Code Reviewer");
    expect(result.readiness.overall).toBe(0.2);
    expect(result.firstQuestion.id).toBe("q_init");
  });

  it("MockPlanningProvider rejects when configured to throw", async () => {
    const provider = new MockPlanningProvider(
      null,
      new PlanningProviderError("PROVIDER_UNAVAILABLE", "Model unavailable"),
    );

    await expect(
      provider.generateStructured({
        modelAlias: "fast",
        systemPrompt: "sys",
        userPrompt: "user",
        responseSchema: ideaNormalizationOutputSchema,
      }),
    ).rejects.toThrow("Model unavailable");
  });

  it("MockPlanningProvider throws INVALID_RESPONSE when output fails schema validation", async () => {
    const provider = new MockPlanningProvider({ someGarbage: 42 });

    await expect(
      provider.generateStructured({
        modelAlias: "balanced",
        systemPrompt: "sys",
        userPrompt: "user",
        responseSchema: ideaNormalizationOutputSchema,
      }),
    ).rejects.toThrow(PlanningProviderError);

    try {
      await provider.generateStructured({
        modelAlias: "balanced",
        systemPrompt: "sys",
        userPrompt: "user",
        responseSchema: ideaNormalizationOutputSchema,
      });
    } catch (err) {
      expect(err).toBeInstanceOf(PlanningProviderError);
      expect((err as PlanningProviderError).code).toBe("INVALID_RESPONSE");
    }
  });
});

// ---------------------------------------------------------------------------
// Structured output with real planning schema
// ---------------------------------------------------------------------------

describe("structured output with planning schemas", () => {
  it("validates questionSelectionOutput via MockPlanningProvider", async () => {
    const mockOutput = {
      readiness: {
        overall: 0.5,
        readyForGeneration: false,
        dimensions: [],
        criticalGaps: ["scope_boundary"],
        unresolvedCount: 2,
      },
      criticalGaps: ["scope_boundary"],
      contradictions: [],
      nextQuestion: {
        id: "q_scope",
        topic: "scope_boundary",
        prompt: "What are the core MVP features?",
        whyItMatters: "Defines delivery scope",
        answerType: "multi_select" as const,
        options: [
          {
            id: "opt_auth",
            label: "Authentication",
            recommended: true,
          },
        ],
        allowSkip: false,
      },
      blueprintPatch: [],
      unresolvedAdditions: [],
    };

    const provider = new MockPlanningProvider(mockOutput);
    const result = await provider.generateStructured({
      modelAlias: "balanced",
      systemPrompt: "sys",
      userPrompt: "user",
      responseSchema: questionSelectionOutputSchema,
    });

    expect(result.readiness.overall).toBe(0.5);
    expect(result.nextQuestion?.id).toBe("q_scope");
    expect(result.blueprintPatch).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// Capability routing
// ---------------------------------------------------------------------------

describe("capability routing", () => {
  it("exposes modelAlias as typed union in StructuredGenerationInput", () => {
    const input: StructuredGenerationInput<unknown> = {
      modelAlias: "deep",
      systemPrompt: "sys",
      userPrompt: "usr",
      responseSchema: ideaNormalizationOutputSchema,
      temperature: 0.2,
      maxTokens: 8192,
    };
    expect(input.modelAlias).toBe("deep");
    expect(input.maxTokens).toBe(8192);
  });
});

// ---------------------------------------------------------------------------
// Error mapping
// ---------------------------------------------------------------------------

describe("PlanningProviderError", () => {
  it("carries code and is instanceof Error", () => {
    const err = new PlanningProviderError("TIMEOUT", "Request timed out");
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(PlanningProviderError);
    expect(err.code).toBe("TIMEOUT");
    expect(err.message).toBe("Request timed out");
    expect(err.name).toBe("PlanningProviderError");
  });

  it("MALFORMED_RESPONSE and INVALID_RESPONSE codes are valid", () => {
    const codes: Array<PlanningProviderError["code"]> = [
      "MALFORMED_RESPONSE",
      "INVALID_RESPONSE",
      "TIMEOUT",
      "PROVIDER_UNAVAILABLE",
    ];
    expect(codes).toHaveLength(4);
  });
});

// ---------------------------------------------------------------------------
// GeminiPlanningProvider integration unit tests
// ---------------------------------------------------------------------------

describe("GeminiPlanningProvider", () => {
  const validNormalization = {
    normalizedTitle: "AI Code Reviewer",
    summary: "Automated code review for GitHub PRs",
    targetUser: "Dev teams",
    primaryProblem: "Slow manual reviews",
    suggestedSubtype: "saas_web" as const,
    initialNodes: [],
    initialDependencies: [],
    firstQuestion: {
      id: "q_target",
      topic: "target_user",
      prompt: "Who is the user?",
      whyItMatters: "Focus",
      answerType: "text" as const,
      options: [],
      allowSkip: false,
    },
    readiness: {
      overall: 0.15,
      readyForGeneration: false,
      dimensions: [],
      criticalGaps: ["scope_boundary"],
      unresolvedCount: 4,
    },
  };

  it("returns parsed data on valid JSON response", async () => {
    mockGenerateContent.mockResolvedValueOnce({
      response: {
        text: () => JSON.stringify(validNormalization),
      },
    });

    const provider = new GeminiPlanningProvider("test-api-key");
    const result = await provider.generateStructured({
      modelAlias: "balanced",
      systemPrompt: "sys",
      userPrompt: "user",
      responseSchema: ideaNormalizationOutputSchema,
    });

    expect(result.normalizedTitle).toBe("AI Code Reviewer");
    expect(mockGenerateContent).toHaveBeenCalledTimes(1);
  });

  it("performs 1 repair turn on malformed output and succeeds if repair succeeds", async () => {
    // 1st attempt: invalid json / missing fields
    mockGenerateContent.mockResolvedValueOnce({
      response: {
        text: () => "not a valid json",
      },
    });
    // 2nd attempt (repair): valid json
    mockGenerateContent.mockResolvedValueOnce({
      response: {
        text: () => JSON.stringify(validNormalization),
      },
    });

    const provider = new GeminiPlanningProvider("test-api-key");
    const result = await provider.generateStructured({
      modelAlias: "balanced",
      systemPrompt: "sys",
      userPrompt: "user",
      responseSchema: ideaNormalizationOutputSchema,
    });

    expect(result.normalizedTitle).toBe("AI Code Reviewer");
    expect(mockGenerateContent).toHaveBeenCalledTimes(2);
  });

  it("throws MALFORMED_RESPONSE if both initial and repair attempts fail", async () => {
    mockGenerateContent.mockResolvedValueOnce({
      response: { text: () => "{}" },
    });
    mockGenerateContent.mockResolvedValueOnce({
      response: { text: () => "{}" },
    });

    const provider = new GeminiPlanningProvider("test-api-key");
    await expect(
      provider.generateStructured({
        modelAlias: "balanced",
        systemPrompt: "sys",
        userPrompt: "user",
        responseSchema: ideaNormalizationOutputSchema,
      }),
    ).rejects.toThrow(PlanningProviderError);
  });

  it("throws PROVIDER_UNAVAILABLE when Gemini API network request throws", async () => {
    mockGenerateContent.mockRejectedValueOnce(new Error("Network connection lost"));

    const provider = new GeminiPlanningProvider("test-api-key");
    await expect(
      provider.generateStructured({
        modelAlias: "fast",
        systemPrompt: "sys",
        userPrompt: "user",
        responseSchema: ideaNormalizationOutputSchema,
      }),
    ).rejects.toThrow("Gemini API error: Network connection lost");
  });
});
