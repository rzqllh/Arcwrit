import { createApi } from "./app";
import { authenticateRequest, type ApiEnvironment } from "./auth";
import { decryptApiKey } from "./ai/encryption";
import { validateGeminiApiKey } from "./ai/gemini-provider";

const api = createApi({
  authenticate: authenticateRequest,
  createId: () => crypto.randomUUID(),
  now: () => new Date().toISOString(),
});

type ApiFetchArgs = Parameters<typeof api.fetch>;

function bearerToken(request: Request): string | null {
  return request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1] ?? null;
}

function isPlanningRequest(url: URL): boolean {
  return (
    url.pathname.startsWith("/api/v1/planning-sessions/") ||
    /^\/api\/v1\/projects\/[^/]+\/planning-sessions$/.test(url.pathname)
  );
}

function encryptionSecret(environment: ApiEnvironment): string {
  return (
    environment.BYOK_ENCRYPTION_SECRET ||
    environment.MASTER_ENCRYPTION_KEY ||
    "default-development-master-secret-key-32-chars"
  );
}

async function environmentWithUserByok(
  request: Request,
  environment: ApiEnvironment,
): Promise<ApiEnvironment> {
  const token = bearerToken(request);
  if (!token) return environment;

  try {
    const authenticated = await authenticateRequest(token, environment);
    const credential = await authenticated.credentialStore.getCredential(
      authenticated.userId,
      "gemini",
    );

    if (!credential || credential.validationStatus !== "valid") {
      return environment;
    }

    const apiKey = await decryptApiKey(
      credential,
      authenticated.userId,
      "gemini",
      encryptionSecret(environment),
    );

    return {
      ...environment,
      GEMINI_API_KEY: apiKey,
    };
  } catch (error) {
    console.warn("[BYOK ROUTING] Falling back to hosted Gemini key", error);
    return environment;
  }
}

function settingsError(message: string, status = 400): Response {
  return Response.json(
    {
      error: {
        code: "INVALID_API_KEY",
        message,
        requestId: crypto.randomUUID(),
      },
    },
    { status },
  );
}

async function validateUserGeminiKey(
  request: Request,
  environment: ApiEnvironment,
): Promise<Response | null> {
  const url = new URL(request.url);
  const validatePath = "/api/v1/settings/ai-credentials/gemini/validate";
  const savePath = "/api/v1/settings/ai-credentials/gemini";
  const shouldValidate =
    (url.pathname === validatePath && request.method === "POST") ||
    (url.pathname === savePath && request.method === "PUT");

  if (!shouldValidate) return null;

  const token = bearerToken(request);
  if (!token) return null;

  try {
    await authenticateRequest(token, environment);
  } catch {
    return null;
  }

  let body: { apiKey?: string };
  try {
    body = (await request.clone().json()) as { apiKey?: string };
  } catch {
    return settingsError("Payload kunci API tidak valid.");
  }

  const apiKey = body.apiKey?.trim();
  if (!apiKey || apiKey.length < 8) {
    return settingsError("Kunci API Gemini tidak valid atau terlalu pendek.");
  }

  try {
    await validateGeminiApiKey(apiKey);
  } catch (error) {
    return settingsError(
      error instanceof Error
        ? error.message
        : "Kunci API Gemini tidak dapat diverifikasi.",
    );
  }

  if (url.pathname === validatePath) {
    return Response.json({ valid: true });
  }

  // PUT continues into the canonical settings route after the live check passes,
  // so encryption and persistence remain centralized in app.ts.
  return null;
}

async function handleFetch(...args: ApiFetchArgs): Promise<Response> {
  const [request, environment, executionContext] = args;
  const typedEnvironment = environment as ApiEnvironment;

  const validationResponse = await validateUserGeminiKey(
    request,
    typedEnvironment,
  );
  if (validationResponse) return validationResponse;

  const effectiveEnvironment = isPlanningRequest(new URL(request.url))
    ? await environmentWithUserByok(request, typedEnvironment)
    : typedEnvironment;

  return api.fetch(request, effectiveEnvironment, executionContext);
}

export default {
  fetch: handleFetch,
};
