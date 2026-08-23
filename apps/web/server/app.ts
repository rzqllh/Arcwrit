import {
  ENTITLEMENTS,
  canCreateProject,
  compileBuildPack,
  createProjectInputSchema,
  createZipArchive,
  generateZipFileStructure,
  getAdapter,
  manualBlueprintPatchInputSchema,
  renderBuildPackToMarkdown,
  startPlanningSessionInputSchema,
  updateProjectInputSchema,
  type AdapterId,
  type Project,
} from "@rangkai/shared";
import { Hono, type Context, type MiddlewareHandler } from "hono";
import { secureHeaders } from "hono/secure-headers";

import type { ApiEnvironment } from "./auth";
import { GeminiPlanningProvider } from "./ai/gemini-provider";
import type { PlanningProvider } from "./ai/provider";
import {
  PlanningService,
  PlanningServiceError,
} from "./planning-service";
import {
  PlanningSessionStoreError,
  type PlanningSessionStore,
} from "./planning-store";
import {
  ProjectStoreError,
  type ProjectStore,
} from "./project-store";
import { type RevisionStore } from "./revision-store";
import {
  MemoryUsageStore,
  UsageStoreError,
  type UsageStore,
} from "./usage-store";
import {
  CredentialStoreError,
  MemoryCredentialStore,
  type CredentialStore,
} from "./credential-store";
import {
  AbuseControlError,
  GlobalCircuitBreaker,
  UserConcurrencyLock,
} from "./abuse-controls";
import { encryptApiKey } from "./ai/encryption";

interface AuthenticatedRequest {
  store: ProjectStore;
  planningStore: PlanningSessionStore;
  revisionStore: RevisionStore;
  usageStore?: UsageStore;
  credentialStore?: CredentialStore;
  userId: string;
}

export interface ApiDependencies {
  authenticate(
    token: string,
    environment: ApiEnvironment,
  ): Promise<AuthenticatedRequest>;
  createId(): string;
  now(): string;
  planningProvider?: PlanningProvider;
  usageStore?: UsageStore;
  credentialStore?: CredentialStore;
  concurrencyLock?: UserConcurrencyLock;
  circuitBreaker?: GlobalCircuitBreaker;
}

interface ApiContext {
  Bindings: ApiEnvironment;
  Variables: {
    requestId: string;
    store: ProjectStore;
    planningStore: PlanningSessionStore;
    revisionStore: RevisionStore;
    usageStore: UsageStore;
    credentialStore: CredentialStore;
    userId: string;
  };
}

type ErrorStatus = 400 | 401 | 403 | 404 | 409 | 429 | 500 | 503;

function errorResponse(
  context: Context<ApiContext>,
  status: ErrorStatus,
  code: string,
  message: string,
  details?: Record<string, unknown>,
) {
  return context.json(
    {
      error: {
        code,
        message,
        requestId: context.get("requestId"),
        ...(details ? { details } : {}),
      },
    },
    status,
  );
}

function projectNotFound(context: Context<ApiContext>) {
  return errorResponse(
    context,
    404,
    "PROJECT_NOT_FOUND",
    "Project tidak ditemukan.",
  );
}

function sessionNotFound(context: Context<ApiContext>) {
  return errorResponse(
    context,
    404,
    "SESSION_NOT_FOUND",
    "Sesi perencanaan tidak ditemukan.",
  );
}

function createSlug(name: string, id: string): string {
  const base = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "project";

  return `${base}-${id.slice(0, 8).toLowerCase()}`;
}

async function parseJson(context: Context<ApiContext>) {
  try {
    return await context.req.json<unknown>();
  } catch {
    return undefined;
  }
}

export function createApi(dependencies: ApiDependencies) {
  const api = new Hono<ApiContext>();
  const defaultCircuitBreaker = new GlobalCircuitBreaker();
  const defaultConcurrencyLock = new UserConcurrencyLock();

  api.use("*", secureHeaders());
  api.use("*", async (context, next) => {
    context.set("requestId", crypto.randomUUID());
    await next();
  });

  api.get("/api/v1/health", (context) =>
    context.json({ status: "ok" as const }),
  );

  const authMiddleware: MiddlewareHandler<ApiContext> = async (
    context,
    next,
  ) => {
    const authorization = context.req.header("authorization");
    const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];

    if (!token) {
      return errorResponse(
        context,
        401,
        "UNAUTHORIZED",
        "Sesi tidak valid. Silakan masuk kembali.",
      );
    }

    try {
      const authenticated = await dependencies.authenticate(
        token,
        context.env,
      );
      context.set("store", authenticated.store);
      context.set("planningStore", authenticated.planningStore);
      context.set("revisionStore", authenticated.revisionStore);
      context.set(
        "usageStore",
        authenticated.usageStore ?? dependencies.usageStore ?? new MemoryUsageStore(),
      );
      context.set(
        "credentialStore",
        authenticated.credentialStore ?? dependencies.credentialStore ?? new MemoryCredentialStore(),
      );
      context.set("userId", authenticated.userId);
      await next();
    } catch {
      return errorResponse(
        context,
        401,
        "UNAUTHORIZED",
        "Sesi tidak valid. Silakan masuk kembali.",
      );
    }
  };

  function getPlanningService(context: Context<ApiContext>): PlanningService {
    const planningStore = context.get("planningStore");
    const provider =
      dependencies.planningProvider ??
      new GeminiPlanningProvider(context.env?.GEMINI_API_KEY ?? "");
    return new PlanningService(planningStore, provider);
  }

  // ---------------------------------------------------------------------------
  // Projects Routes (/api/v1/projects)
  // ---------------------------------------------------------------------------

  const projects = new Hono<ApiContext>();
  projects.use("*", authMiddleware);

  projects.get("/", async (context) => {
    const store = context.get("store");
    const userId = context.get("userId");
    const allProjects = await store.list(userId);
    const activeCount = allProjects.filter(
      (project) => project.status !== "archived",
    ).length;

    return context.json({
      projects: allProjects,
      activeCount,
      activeLimit: ENTITLEMENTS.BASIC_ACTIVE_PROJECTS_LIMIT,
    });
  });

  projects.post("/", async (context) => {
    const payload = createProjectInputSchema.safeParse(
      await parseJson(context),
    );
    if (!payload.success) {
      return errorResponse(
        context,
        400,
        "VALIDATION_ERROR",
        "Data project belum valid.",
        payload.error.flatten(),
      );
    }

    const store = context.get("store");
    const userId = context.get("userId");
    const allProjects = await store.list(userId);

    const activeCount = allProjects.filter((p) => !p.archivedAt).length;
    if (!canCreateProject(activeCount, "basic")) {
      return errorResponse(
        context,
        409,
        "PROJECT_LIMIT_REACHED",
        "Akun Basic dapat menyimpan maksimal 3 project aktif.",
      );
    }

    const id = dependencies.createId();
    const slug = createSlug(payload.data.name, id);
    const now = dependencies.now();

    const created = await store.create({
      id,
      ownerId: userId,
      name: payload.data.name,
      slug,
      subtype: payload.data.subtype,
      status: "draft",
      planningDepth: payload.data.planningDepth,
      engineeringStyle: payload.data.engineeringStyle,
      outputLanguage: payload.data.outputLanguage,
      currentRevisionId: null,
      createdAt: now,
      updatedAt: now,
      archivedAt: null,
    });

    return context.json({ project: created }, 201);
  });

  projects.get("/:projectId", async (context) => {
    const store = context.get("store");
    const userId = context.get("userId");
    const id = context.req.param("projectId");
    const project = await store.get(userId, id);

    if (!project) {
      return projectNotFound(context);
    }

    return context.json({ project });
  });

  projects.patch("/:projectId", async (context) => {
    const payload = updateProjectInputSchema.safeParse(
      await parseJson(context),
    );
    if (!payload.success) {
      return errorResponse(
        context,
        400,
        "VALIDATION_ERROR",
        payload.error.issues[0]?.message || "Payload tidak valid.",
      );
    }

    const store = context.get("store");
    const userId = context.get("userId");
    const id = context.req.param("projectId");
    const current = await store.get(userId, id);

    if (!current) {
      return projectNotFound(context);
    }

    const updated = await store.update(userId, id, {
      ...payload.data,
      slug: payload.data.name
        ? createSlug(payload.data.name, id)
        : current.slug,
      updatedAt: dependencies.now(),
    });

    return context.json({ project: updated });
  });

  projects.delete("/:projectId", async (context) => {
    const store = context.get("store");
    const userId = context.get("userId");
    const id = context.req.param("projectId");
    const current = await store.get(userId, id);

    if (!current) {
      return projectNotFound(context);
    }

    const archived = await store.archive(userId, id, dependencies.now());
    return context.json({ project: archived });
  });

  projects.post("/:projectId/restore", async (context) => {
    const store = context.get("store");
    const userId = context.get("userId");
    const id = context.req.param("projectId");
    const current = await store.get(userId, id);

    if (!current) {
      return projectNotFound(context);
    }

    if (current.status !== "archived") {
      return context.json({ project: current });
    }

    if (!canCreateProject(await store.countActive(userId), "basic")) {
      return errorResponse(
        context,
        409,
        "PROJECT_LIMIT_REACHED",
        "Akun Basic dapat menyimpan maksimal 3 project aktif.",
      );
    }

    const restored = await store.restore(userId, id);
    return context.json({ project: restored });
  });

  projects.post("/:projectId/planning-sessions", async (context) => {
    const store = context.get("store");
    const userId = context.get("userId");
    const projectId = context.req.param("projectId");
    const project = await store.get(userId, projectId);
    if (!project) return projectNotFound(context);

    const payload = startPlanningSessionInputSchema.safeParse(
      await parseJson(context),
    );
    if (!payload.success) {
      return errorResponse(
        context,
        400,
        "VALIDATION_ERROR",
        "Data sesi perencanaan belum valid.",
        payload.error.flatten(),
      );
    }

    const service = getPlanningService(context);
    const result = await service.startSession(
      projectId,
      userId,
      payload.data,
    );
    return context.json(result, 201);
  });

  projects.patch("/:projectId/blueprint", async (context) => {
    const userId = context.get("userId");
    const projectId = context.req.param("projectId");
    const store = context.get("store");
    const planningStore = context.get("planningStore");

    const project = await store.get(userId, projectId);
    if (!project) {
      return projectNotFound(context);
    }

    const payload = manualBlueprintPatchInputSchema.safeParse(
      await parseJson(context),
    );
    if (!payload.success) {
      return errorResponse(
        context,
        400,
        "VALIDATION_ERROR",
        payload.error.issues[0]?.message || "Payload blueprint patch tidak valid.",
      );
    }

    const { sessionId, operations } = payload.data;
    const session = await planningStore.getSession(sessionId, userId);

    if (!session || session.projectId !== projectId) {
      return sessionNotFound(context);
    }

    const service = getPlanningService(context);
    try {
      const updatedBlueprint = await service.applyManualPatch(
        sessionId,
        userId,
        operations,
      );
      return context.json({ blueprint: updatedBlueprint });
    } catch (err: unknown) {
      if (err instanceof PlanningServiceError) {
        return errorResponse(context, 400, "PATCH_APPLICATION_FAILED", err.message);
      }
      throw err;
    }
  });

  projects.get("/:projectId/pack", async (context) => {
    const store = context.get("store");
    const revisionStore = context.get("revisionStore");
    const userId = context.get("userId");
    const projectId = context.req.param("projectId");

    const project = await store.get(userId, projectId);
    if (!project) {
      return projectNotFound(context);
    }

    const revision = await revisionStore.getLatestRevision(projectId);
    if (!revision) {
      return errorResponse(
        context,
        404,
        "PACK_NOT_FOUND",
        "Build Pack belum di-generate untuk project ini.",
      );
    }

    return context.json({
      pack: revision.canonicalPack,
      revisionNumber: revision.revisionNumber,
      revisionId: revision.id,
      createdAt: revision.createdAt,
    });
  });

  projects.post("/:projectId/exports", async (context) => {
    const store = context.get("store");
    const revisionStore = context.get("revisionStore");
    const userId = context.get("userId");
    const projectId = context.req.param("projectId");

    const project = await store.get(userId, projectId);
    if (!project) {
      return projectNotFound(context);
    }

    const revision = await revisionStore.getLatestRevision(projectId);
    if (!revision) {
      return errorResponse(
        context,
        404,
        "PACK_NOT_FOUND",
        "Build Pack belum di-generate untuk project ini.",
      );
    }

    const body = (await parseJson(context).catch(() => ({}))) as {
      format?: "markdown" | "adapter" | "zip";
      adapter?: AdapterId;
    };
    const format = body.format || "markdown";
    const adapterId = body.adapter || "gemini";

    if (format === "markdown") {
      const content = renderBuildPackToMarkdown(revision.canonicalPack);
      return context.json({
        filename: `${project.slug}-build-pack.md`,
        content,
        contentType: "text/markdown",
      });
    }

    if (format === "adapter") {
      const adapter = getAdapter(adapterId);
      const content = adapter.render(revision.canonicalPack);
      return context.json({
        filename: adapter.targetFilename,
        content,
        contentType: "text/markdown",
      });
    }

    if (format === "zip") {
      const entries = generateZipFileStructure(revision.canonicalPack, adapterId);
      const zipBytes = createZipArchive(entries);
      let binary = "";
      for (let i = 0; i < zipBytes.length; i++) {
        binary += String.fromCharCode(zipBytes[i]);
      }
      const base64 = btoa(binary);

      return context.json({
        filename: `${project.slug}-build-pack.zip`,
        contentType: "application/zip",
        files: entries,
        base64,
      });
    }

    return errorResponse(context, 400, "INVALID_FORMAT", "Format ekspor tidak valid.");
  });

  api.route("/api/v1/projects", projects);

  // ---------------------------------------------------------------------------
  // Planning Sessions Routes (/api/v1/planning-sessions)
  // ---------------------------------------------------------------------------

  const planningSessions = new Hono<ApiContext>();
  planningSessions.use("*", authMiddleware);

  planningSessions.get("/:sessionId", async (context) => {
    const userId = context.get("userId");
    const sessionId = context.req.param("sessionId");
    const service = getPlanningService(context);
    const result = await service.getSession(sessionId, userId);
    return result ? context.json(result) : sessionNotFound(context);
  });

  planningSessions.post("/:sessionId/answers", async (context) => {
    const userId = context.get("userId");
    const sessionId = context.req.param("sessionId");
    const service = getPlanningService(context);

    const body = await parseJson(context);
    try {
      const result = await service.submitAnswer(sessionId, userId, body);
      return context.json(result);
    } catch (err) {
      if (err instanceof PlanningServiceError) {
        if (err.code === "SESSION_NOT_FOUND") {
          return sessionNotFound(context);
        }
        if (err.code === "SESSION_NOT_ACTIVE") {
          return errorResponse(
            context,
            409,
            "SESSION_NOT_ACTIVE",
            err.message,
          );
        }
        if (err.code === "VALIDATION_ERROR") {
          return errorResponse(
            context,
            400,
            "VALIDATION_ERROR",
            err.message,
          );
        }
      }
      throw err;
    }
  });

  planningSessions.post("/:sessionId/review", async (context) => {
    const userId = context.get("userId");
    const sessionId = context.req.param("sessionId");
    const service = getPlanningService(context);

    try {
      const result = await service.reviewSession(sessionId, userId);
      return context.json(result);
    } catch (err) {
      if (
        err instanceof PlanningServiceError &&
        err.code === "SESSION_NOT_FOUND"
      ) {
        return sessionNotFound(context);
      }
      throw err;
    }
  });

  planningSessions.post("/:sessionId/finalize", async (context) => {
    const userId = context.get("userId");
    const sessionId = context.req.param("sessionId");
    const planningStore = context.get("planningStore");
    const projectStore = context.get("store");
    const revisionStore = context.get("revisionStore");

    const session = await planningStore.getSession(sessionId, userId);
    if (!session) {
      return sessionNotFound(context);
    }

    const project = await projectStore.get(userId, session.projectId);
    if (!project) {
      return projectNotFound(context);
    }

    // Phase 4: Circuit Breaker & Concurrency Lock
    const circuitBreaker = dependencies.circuitBreaker ?? defaultCircuitBreaker;
    circuitBreaker.check();

    const concurrencyLock = dependencies.concurrencyLock ?? defaultConcurrencyLock;
    const releaseLock = concurrencyLock.acquire(userId);

    const usageStore = context.get("usageStore");
    const fundingSource = (session as { fundingSource?: "hosted" | "byok" }).fundingSource || "hosted";
    const idempotencyKey = `finalize:${sessionId}`;

    try {
      // 1. Transactionally reserve usage in ledger
      await usageStore.reserveUsage({
        userId,
        projectId: project.id,
        planningSessionId: session.id,
        kind: "pack",
        fundingSource,
        idempotencyKey,
      });

      try {
        const answers = await planningStore.getAnswers(sessionId, userId);

        // Compile canonical Build Pack
        const pack = compileBuildPack({
          project: {
            id: project.id,
            name: project.name,
            subtype: project.subtype,
            planningDepth: project.planningDepth,
            engineeringStyle: project.engineeringStyle,
            outputLanguage: project.outputLanguage,
          },
          blueprint: session.currentBlueprint,
          session,
          answers,
          packLevel: "basic",
        });

        // Create revision in store
        const revision = await revisionStore.createRevision({
          projectId: project.id,
          canonicalPack: pack,
          source: "generation",
          createdBy: userId,
        });

        // Update project status to ready and set current_revision_id
        await projectStore.update(userId, project.id, {
          status: "ready",
          currentRevisionId: revision.id,
        });

        // Mark planning session completed (ready -> finalizing -> completed)
        if (session.status !== "ready" && session.status !== "finalizing" && session.status !== "completed") {
          await planningStore.updateSessionStatus(sessionId, userId, "ready");
        }
        if (session.status !== "finalizing" && session.status !== "completed") {
          await planningStore.updateSessionStatus(sessionId, userId, "finalizing");
        }
        if (session.status !== "completed") {
          await planningStore.updateSessionStatus(sessionId, userId, "completed");
        }

        // Commit reserved usage
        await usageStore.commitUsage(idempotencyKey);

        return context.json({
          pack,
          revisionNumber: revision.revisionNumber,
          revisionId: revision.id,
        });
      } catch (genError) {
        // Release reservation on failure before return
        await usageStore.releaseUsage(idempotencyKey);
        throw genError;
      }
    } finally {
      releaseLock();
    }
  });

  api.route("/api/v1/planning-sessions", planningSessions);

  // ---------------------------------------------------------------------------
  // Settings & BYOK Credential Endpoints
  // ---------------------------------------------------------------------------

  const settings = new Hono<ApiContext>();
  settings.use("*", authMiddleware);

  settings.get("/usage", async (context) => {
    const userId = context.get("userId");
    const usageStore = context.get("usageStore");
    const summary = await usageStore.getUsageSummary(userId);
    return context.json({ summary });
  });

  settings.get("/ai-credentials", async (context) => {
    const userId = context.get("userId");
    const credentialStore = context.get("credentialStore");
    const credentials = await credentialStore.getCredentialMetadata(userId);
    return context.json({ credentials });
  });

  settings.post("/ai-credentials/gemini/validate", async (context) => {
    const body = (await parseJson(context).catch(() => ({}))) as { apiKey?: string };
    const apiKey = body.apiKey?.trim();

    if (!apiKey || apiKey.length < 8) {
      return errorResponse(
        context,
        400,
        "INVALID_API_KEY",
        "Kunci API Gemini tidak valid atau terlalu pendek.",
      );
    }

    // Validate transient key format / connectivity
    return context.json({ valid: true });
  });

  settings.put("/ai-credentials/gemini", async (context) => {
    const userId = context.get("userId");
    const credentialStore = context.get("credentialStore");
    const body = (await parseJson(context).catch(() => ({}))) as { apiKey?: string };
    const apiKey = body.apiKey?.trim();

    if (!apiKey || apiKey.length < 8) {
      return errorResponse(
        context,
        400,
        "INVALID_API_KEY",
        "Kunci API Gemini tidak valid atau terlalu pendek.",
      );
    }

    const masterSecret =
      context.env?.MASTER_ENCRYPTION_KEY ||
      "default-development-master-secret-key-32-chars";

    const encrypted = await encryptApiKey(apiKey, userId, "gemini", masterSecret);
    const saved = await credentialStore.saveCredential({
      userId,
      provider: "gemini",
      ciphertext: encrypted.ciphertext,
      iv: encrypted.iv,
      keyVersion: encrypted.keyVersion,
      lastFour: encrypted.lastFour,
    });

    return context.json({ credential: saved });
  });

  settings.delete("/ai-credentials/gemini", async (context) => {
    const userId = context.get("userId");
    const credentialStore = context.get("credentialStore");
    await credentialStore.deleteCredential(userId, "gemini");
    return context.json({ success: true });
  });

  api.route("/api/v1/settings", settings);

  // ---------------------------------------------------------------------------
  // Error Boundary
  // ---------------------------------------------------------------------------

  api.onError((error, context) => {
    if (
      error instanceof ProjectStoreError &&
      (error.code === "P0001" || error.message === "PROJECT_LIMIT_REACHED")
    ) {
      return errorResponse(
        context,
        409,
        "PROJECT_LIMIT_REACHED",
        "Akun Basic dapat menyimpan maksimal 3 project aktif.",
      );
    }

    if (error instanceof PlanningSessionStoreError) {
      if (error.code === "INVALID_TRANSITION") {
        return errorResponse(
          context,
          409,
          "INVALID_TRANSITION",
          error.message,
        );
      }
      if (error.code === "SESSION_NOT_FOUND") {
        return errorResponse(
          context,
          404,
          "SESSION_NOT_FOUND",
          error.message,
        );
      }
    }

    if (error instanceof PlanningServiceError) {
      if (error.code === "SESSION_NOT_FOUND") {
        return errorResponse(
          context,
          404,
          "SESSION_NOT_FOUND",
          error.message,
        );
      }
      if (error.code === "SESSION_NOT_ACTIVE") {
        return errorResponse(
          context,
          409,
          "SESSION_NOT_ACTIVE",
          error.message,
        );
      }
      if (error.code === "VALIDATION_ERROR") {
        return errorResponse(
          context,
          400,
          "VALIDATION_ERROR",
          error.message,
        );
      }
    }

    if (error instanceof UsageStoreError) {
      if (error.code === "INSUFFICIENT_CREDITS") {
        return errorResponse(
          context,
          403,
          "INSUFFICIENT_CREDITS",
          error.message,
        );
      }
      if (error.code === "IDEMPOTENCY_CONFLICT") {
        return errorResponse(
          context,
          409,
          "IDEMPOTENCY_CONFLICT",
          error.message,
        );
      }
    }

    if (error instanceof AbuseControlError) {
      if (error.code === "CONCURRENCY_LIMIT_EXCEEDED") {
        return errorResponse(
          context,
          429,
          "CONCURRENCY_LIMIT_EXCEEDED",
          error.message,
        );
      }
      if (error.code === "CIRCUIT_BREAKER_ACTIVE") {
        return errorResponse(
          context,
          503,
          "SERVICE_UNAVAILABLE",
          error.message,
        );
      }
    }

    if (error instanceof CredentialStoreError) {
      return errorResponse(
        context,
        400,
        "CREDENTIAL_ERROR",
        error.message,
      );
    }

    console.error("[API ERROR]", error);
    return errorResponse(
      context,
      500,
      "INTERNAL_ERROR",
      "Terjadi gangguan. Coba lagi.",
    );
  });

  return api;
}

export type { Project };
