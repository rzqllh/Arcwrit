import type {
  AnswerInput,
  BasicBuildPack,
  Blueprint,
  BlueprintPatchOp,
  DecisionState,
  PlanningSessionDetailResponse,
  ProBuildPack,
  ReadinessScore,
  UnresolvedDecision,
} from "@rangkai/shared";

export interface PlanningSessionApi {
  createPlanningSession(
    projectId: string,
    idea: string,
  ): Promise<PlanningSessionDetailResponse>;
  getPlanningSession(
    sessionId: string,
  ): Promise<PlanningSessionDetailResponse>;
  submitAnswer(
    sessionId: string,
    input: {
      questionId: string;
      answer: AnswerInput;
      decisionState: DecisionState;
    },
  ): Promise<PlanningSessionDetailResponse>;
  reviewPlanningSession(
    sessionId: string,
  ): Promise<{
    readiness: ReadinessScore;
    unresolved: UnresolvedDecision[];
    summary: string;
  }>;
  applyBlueprintPatch(
    projectId: string,
    sessionId: string,
    operations: BlueprintPatchOp[],
  ): Promise<{ blueprint: Blueprint }>;
  finalizePlanningSession(
    sessionId: string,
  ): Promise<{
    pack: BasicBuildPack | ProBuildPack;
    revisionNumber: number;
    revisionId: string;
  }>;
}

export class HttpPlanningSessionApi implements PlanningSessionApi {
  constructor(private readonly getAccessToken: () => Promise<string | null>) {}

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const token = await this.getAccessToken();
    if (!token) {
      throw new Error("Sesi tidak valid. Silakan masuk kembali.");
    }

    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...((options.headers as Record<string, string>) || {}),
    };

    const response = await fetch(path, {
      ...options,
      headers,
    });

    const body = await response.json();

    if (!response.ok) {
      const message =
        body?.error?.message || "Terjadi kesalahan saat memproses permintaan.";
      const error = new Error(message);
      (error as unknown as { code?: string }).code = body?.error?.code;
      throw error;
    }

    return body as T;
  }

  async createPlanningSession(
    projectId: string,
    idea: string,
  ): Promise<PlanningSessionDetailResponse> {
    return this.request<PlanningSessionDetailResponse>(
      `/api/v1/projects/${projectId}/planning-sessions`,
      {
        method: "POST",
        body: JSON.stringify({ idea }),
      },
    );
  }

  async getPlanningSession(
    sessionId: string,
  ): Promise<PlanningSessionDetailResponse> {
    return this.request<PlanningSessionDetailResponse>(
      `/api/v1/planning-sessions/${sessionId}`,
      { method: "GET" },
    );
  }

  async submitAnswer(
    sessionId: string,
    input: {
      questionId: string;
      answer: AnswerInput;
      decisionState: DecisionState;
    },
  ): Promise<PlanningSessionDetailResponse> {
    return this.request<PlanningSessionDetailResponse>(
      `/api/v1/planning-sessions/${sessionId}/answers`,
      {
        method: "POST",
        body: JSON.stringify(input),
      },
    );
  }

  async reviewPlanningSession(sessionId: string): Promise<{
    readiness: ReadinessScore;
    unresolved: UnresolvedDecision[];
    summary: string;
  }> {
    return this.request<{
      readiness: ReadinessScore;
      unresolved: UnresolvedDecision[];
      summary: string;
    }>(`/api/v1/planning-sessions/${sessionId}/review`, {
      method: "POST",
    });
  }

  async applyBlueprintPatch(
    projectId: string,
    sessionId: string,
    operations: BlueprintPatchOp[],
  ): Promise<{ blueprint: Blueprint }> {
    return this.request<{ blueprint: Blueprint }>(
      `/api/v1/projects/${projectId}/blueprint`,
      {
        method: "PATCH",
        body: JSON.stringify({ sessionId, operations }),
      },
    );
  }

  async finalizePlanningSession(sessionId: string): Promise<{
    pack: BasicBuildPack | ProBuildPack;
    revisionNumber: number;
    revisionId: string;
  }> {
    return this.request<{
      pack: BasicBuildPack | ProBuildPack;
      revisionNumber: number;
      revisionId: string;
    }>(`/api/v1/planning-sessions/${sessionId}/finalize`, {
      method: "POST",
    });
  }
}

export function createPlanningSessionApi(
  accessToken: string,
): PlanningSessionApi {
  return new HttpPlanningSessionApi(() => Promise.resolve(accessToken));
}
