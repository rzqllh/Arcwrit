import { apiErrorSchema } from "@rangkai/shared";

export interface UsageSummary {
  userId: string;
  plan: "basic" | "pro";
  lifetimeBasicPacksUsed: number;
  lifetimeBasicPacksRemaining: number;
  hostedPackLimit: number;
  canGeneratePack: boolean;
}

export interface CredentialMetadata {
  id: string;
  provider: "gemini";
  lastFour: string;
  validationStatus: "valid" | "invalid" | "revoked";
  validatedAt: string;
  createdAt: string;
}

export class SettingsApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
    readonly requestId?: string,
  ) {
    super(message);
    this.name = "SettingsApiError";
  }
}

export interface SettingsApi {
  getUsage(): Promise<UsageSummary>;
  getAiCredentials(): Promise<CredentialMetadata[]>;
  validateGeminiKey(apiKey: string): Promise<boolean>;
  saveGeminiKey(apiKey: string): Promise<CredentialMetadata>;
  deleteGeminiKey(): Promise<boolean>;
}

export function createSettingsApi(
  accessToken: string,
  request: typeof fetch = fetch,
): SettingsApi {
  async function call<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await request(`/api/v1/settings${path}`, {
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
        throw new SettingsApiError(
          parsed.data.error.code,
          parsed.data.error.message,
          response.status,
          parsed.data.error.requestId,
        );
      }
      throw new SettingsApiError(
        "UNEXPECTED_RESPONSE",
        "Respons server tidak dapat dibaca. Coba lagi.",
        response.status,
      );
    }

    return payload as T;
  }

  return {
    async getUsage() {
      const res = await call<{ summary: UsageSummary }>("/usage");
      return res.summary;
    },

    async getAiCredentials() {
      const res = await call<{ credentials: CredentialMetadata[] }>(
        "/ai-credentials",
      );
      return res.credentials || [];
    },

    async validateGeminiKey(apiKey: string) {
      const res = await call<{ valid: boolean }>(
        "/ai-credentials/gemini/validate",
        {
          method: "POST",
          body: JSON.stringify({ apiKey }),
        },
      );
      return res.valid;
    },

    async saveGeminiKey(apiKey: string) {
      const res = await call<{ credential: CredentialMetadata }>(
        "/ai-credentials/gemini",
        {
          method: "PUT",
          body: JSON.stringify({ apiKey }),
        },
      );
      return res.credential;
    },

    async deleteGeminiKey() {
      const res = await call<{ success: boolean }>(
        "/ai-credentials/gemini",
        {
          method: "DELETE",
        },
      );
      return res.success;
    },
  };
}
