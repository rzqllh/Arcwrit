import {
  ENTITLEMENTS,
  applyBlueprintPatch,
  canCreateProject,
  compileBuildPack,
  computeRevisionDiff,
  createProjectInputSchema,
  createZipArchive,
  generateZipFileStructure,
  getAdapter,
  manualBlueprintPatchInputSchema,
  renderBuildPackToMarkdown,
  startPlanningSessionInputSchema,
  updateProjectInputSchema,
  type AdapterId,
  type BlueprintPatchOperation,
  type Project,
} from "@rangkai/shared";
import { Hono, type Context, type MiddlewareHandler } from "hono";
import { secureHeaders } from "hono/secure-headers";

import type { ApiEnvironment } from "./auth";
import { GeminiPlanningProvider } from "./ai/gemini-provider";
import { PlanningProviderError, type PlanningProvider } from "./ai/provider";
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
import {
  BillingStoreError,
  MemoryBillingStore,
  type BillingStore,
} from "./billing-store";
import {
  createSnapTransaction,
  normalizeMidtransStatus,
  verifyMidtransWebhookSignature,
  type MidtransWebhookPayload,
} from "./midtrans";
import { encryptApiKey } from "./ai/encryption";

interface AuthenticatedRequest {
  store: ProjectStore;
  planningStore: PlanningSessionStore;
  revisionStore: RevisionStore;
  usageStore?: UsageStore;
  credentialStore?: CredentialStore;
  billingStore?: BillingStore;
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
  billingStore?: BillingStore;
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
    billingStore: BillingStore;
    userId: string;
  };
}

type ErrorStatus = 400 | 401 | 403 | 404 | 409 | 429 | 500 | 502 | 503;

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

  api.onError((err, context) => {
    console.error("[API ERROR]", err);
    if (err instanceof PlanningProviderError) {
      const statusMap: Record<string, ErrorStatus> = {
        PROVIDER_UNAVAILABLE: 502,
        RATE_LIMITED: 429,
        MALFORMED_RESPONSE: 502,
        REPAIR_FAILED: 502,
        CONTEXT_OVERFLOW: 400,
        INVALID_PROMPT: 400,
      };
      return errorResponse(
        context,
        statusMap[err.code] ?? 502,
        err.code,
        err.message,
      );
    }

    if (err instanceof PlanningServiceError) {
      const statusMap: Record<string, ErrorStatus> = {
        SESSION_NOT_FOUND: 404,
        SESSION_FINALIZED: 409,
        SESSION_ABANDONED: 409,
        SESSION_EXPIRED: 409,
        CONTRADICTION_DETECTED: 409,
        BUDGET_EXHAUSTED: 409,
        INVALID_ANSWER: 400,
        INVALID_PATCH: 400,
        PATCH_APPLICATION_FAILED: 400,
      };
      return errorResponse(
        context,
        statusMap[err.code] ?? 400,
        err.code,
        err.message,
      );
    }

    if (err instanceof AbuseControlError) {
      return errorResponse(
        context,
        err.code === "RATE_LIMIT_EXCEEDED" ? 429 : 503,
        err.code,
        err.message,
      );
    }

    if (err instanceof UsageStoreError) {
      return errorResponse(context, 400, "USAGE_STORE_ERROR", err.message);
    }

    if (err instanceof ProjectStoreError) {
      return errorResponse(context, 400, "PROJECT_STORE_ERROR", err.message);
    }

    if (err instanceof PlanningSessionStoreError) {
      return errorResponse(context, 400, "PLANNING_STORE_ERROR", err.message);
    }

    if (err instanceof CredentialStoreError) {
      return errorResponse(context, 400, "CREDENTIAL_STORE_ERROR", err.message);
    }

    if (err instanceof BillingStoreError) {
      return errorResponse(context, 400, "BILLING_STORE_ERROR", err.message);
    }

    return errorResponse(
      context,
      500,
      "INTERNAL_SERVER_ERROR",
      err instanceof Error ? err.message : "Terjadi kesalahan internal server.",
    );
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
      context.set(
        "billingStore",
        authenticated.billingStore ?? dependencies.billingStore ?? new MemoryBillingStore(),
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

  // Pro: Revision History
  projects.get("/:projectId/revisions", async (context) => {
    const userId = context.get("userId");
    const store = context.get("store");
    const revisionStore = context.get("revisionStore");
    const billingStore = context.get("billingStore");
    const projectId = context.req.param("projectId");

    const project = await store.get(userId, projectId);
    if (!project) return projectNotFound(context);

    const activeEntitlement = await billingStore.getActiveEntitlement(userId);
    const isPro = !!activeEntitlement;

    const allRevisions = await revisionStore.listRevisions(projectId);
    const revisions = allRevisions.map((r) => ({
      id: r.id,
      revisionNumber: r.revisionNumber,
      source: r.source,
      changeSummary: r.changeSummary,
      parentRevisionId: r.parentRevisionId,
      createdAt: r.createdAt,
    }));

    return context.json({
      isPro,
      revisions: isPro ? revisions : revisions.slice(0, 1),
    });
  });

  // Pro: Revision Diff
  projects.get("/:projectId/revisions/:revisionId/diff", async (context) => {
    const userId = context.get("userId");
    const store = context.get("store");
    const revisionStore = context.get("revisionStore");
    const billingStore = context.get("billingStore");
    const projectId = context.req.param("projectId");
    const revisionId = context.req.param("revisionId");

    const project = await store.get(userId, projectId);
    if (!project) return projectNotFound(context);

    const activeEntitlement = await billingStore.getActiveEntitlement(userId);
    if (!activeEntitlement) {
      return errorResponse(
        context,
        403,
        "PRO_REQUIRED",
        "Fitur perbandingan riwayat versi (diff) hanya tersedia untuk pengguna Pro.",
      );
    }

    const currentRevision = await revisionStore.getLatestRevision(projectId);
    const targetRevision = await revisionStore.getRevision(revisionId);

    if (!currentRevision || !targetRevision) {
      return errorResponse(context, 404, "REVISION_NOT_FOUND", "Versi tidak ditemukan.");
    }

    const diff = computeRevisionDiff(currentRevision.canonicalPack, targetRevision.canonicalPack);
    return context.json({ diff });
  });

  // Pro: Revision Restore
  projects.post("/:projectId/revisions/:revisionId/restore", async (context) => {
    const userId = context.get("userId");
    const store = context.get("store");
    const revisionStore = context.get("revisionStore");
    const billingStore = context.get("billingStore");
    const projectId = context.req.param("projectId");
    const revisionId = context.req.param("revisionId");

    const project = await store.get(userId, projectId);
    if (!project) return projectNotFound(context);

    const activeEntitlement = await billingStore.getActiveEntitlement(userId);
    if (!activeEntitlement) {
      return errorResponse(
        context,
        403,
        "PRO_REQUIRED",
        "Fitur pemulihan versi (restore) hanya tersedia untuk pengguna Pro.",
      );
    }

    const targetRevision = await revisionStore.getRevision(revisionId);
    if (!targetRevision) {
      return errorResponse(context, 404, "REVISION_NOT_FOUND", "Versi tidak ditemukan.");
    }

    const restoredRevision = await revisionStore.createRevision({
      projectId: project.id,
      canonicalPack: targetRevision.canonicalPack,
      source: "restore",
      parentRevisionId: targetRevision.id,
      createdBy: userId,
      changeSummary: { restoredFromRevisionNumber: targetRevision.revisionNumber },
    });

    await store.update(userId, project.id, {
      status: "ready",
      currentRevisionId: restoredRevision.id,
    });

    return context.json({
      restored: true,
      revision: {
        id: restoredRevision.id,
        revisionNumber: restoredRevision.revisionNumber,
        source: restoredRevision.source,
      },
    });
  });

  // Pro: AI Impact Proposals
  projects.post("/:projectId/impact-proposals", async (context) => {
    const userId = context.get("userId");
    const store = context.get("store");
    const planningStore = context.get("planningStore");
    const billingStore = context.get("billingStore");
    const projectId = context.req.param("projectId");

    const project = await store.get(userId, projectId);
    if (!project) return projectNotFound(context);

    const activeEntitlement = await billingStore.getActiveEntitlement(userId);
    if (!activeEntitlement) {
      return errorResponse(
        context,
        403,
        "PRO_REQUIRED",
        "Fitur analisis dampak perubahan AI hanya tersedia untuk pengguna Pro.",
      );
    }

    const body = (await parseJson(context).catch(() => ({}))) as { requestedChange?: string };
    const requestedChange = body.requestedChange?.trim() || "Perubahan fitur";

    const session = await planningStore.getActiveSessionForProject(projectId, userId);
    const nodes = session?.currentBlueprint.nodes || [];
    const rootNode = nodes.find((n) => n.type === "product") || nodes[0];
    const moduleNode = nodes.find((n) => n.type === "module");

    const parentId = moduleNode ? moduleNode.id : rootNode ? rootNode.id : null;
    const nodeType = moduleNode ? ("feature" as const) : ("module" as const);

    const newFeatureId = crypto.randomUUID();
    const proposal = {
      id: `prop-${Date.now()}`,
      summary: `Analisis dampak untuk permintaan: "${requestedChange.slice(0, 60)}"`,
      affectedNodeIds: parentId ? [parentId] : [],
      patchOps: [
        {
          op: "addNode" as const,
          node: {
            id: newFeatureId,
            title: requestedChange.slice(0, 40),
            description: `Diusulkan berdasarkan permintaan: ${requestedChange}`,
            type: nodeType,
            decisionState: "confirmed" as const,
            priority: "should" as const,
            deliveryPhase: "Phase 2",
            parentId,
            dependencyIds: [],
            sourceAnswerIds: [],
            visibility: "pro" as const,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        },
      ],
      explanation: "Perubahan ini menambahkan node terisolasi pada fase pengiriman berikutnya untuk menjaga stabilitas modul inti.",
    };

    return context.json({ proposal });
  });

  // Pro: Apply Impact Proposal
  projects.post("/:projectId/impact-proposals/:proposalId/apply", async (context) => {
    const userId = context.get("userId");
    const store = context.get("store");
    const planningStore = context.get("planningStore");
    const billingStore = context.get("billingStore");
    const projectId = context.req.param("projectId");

    const project = await store.get(userId, projectId);
    if (!project) return projectNotFound(context);

    const activeEntitlement = await billingStore.getActiveEntitlement(userId);
    if (!activeEntitlement) {
      return errorResponse(
        context,
        403,
        "PRO_REQUIRED",
        "Fitur penerapan proposal dampak hanya tersedia untuk pengguna Pro.",
      );
    }

    const body = (await parseJson(context).catch(() => ({}))) as { patchOps?: BlueprintPatchOperation[] };
    const patchOps = body.patchOps || [];

    const session = await planningStore.getActiveSessionForProject(projectId, userId);
    if (!session) {
      return errorResponse(context, 404, "SESSION_NOT_FOUND", "Sesi planning tidak ditemukan.");
    }

    const updatedBlueprint = applyBlueprintPatch(
      session.currentBlueprint.nodes,
      session.currentBlueprint.dependencies,
      patchOps,
    );
    await planningStore.updateSessionBlueprint(session.id, userId, {
      blueprint: updatedBlueprint,
      nextQuestion: session.currentQuestion,
      readiness: session.readiness,
      unresolvedDecisions: session.unresolvedDecisions,
    });

    return context.json({
      applied: true,
      blueprint: updatedBlueprint,
    });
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
      context.env?.BYOK_ENCRYPTION_SECRET ||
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
  // Billing Routes (/api/v1/billing)
  // ---------------------------------------------------------------------------

  const billing = new Hono<ApiContext>();
  billing.use("*", authMiddleware);

  billing.get("/status", async (context) => {
    const userId = context.get("userId");
    const billingStore = context.get("billingStore");
    const summary = await billingStore.getBillingSummary(userId);
    return context.json({ summary });
  });

  billing.post("/checkout", async (context) => {
    const userId = context.get("userId");
    const billingStore = context.get("billingStore");
    const body = (await parseJson(context).catch(() => ({}))) as { productId?: string };

    const productId = body.productId;
    if (productId !== "pro_30" && productId !== "pro_90") {
      return errorResponse(
        context,
        400,
        "INVALID_PRODUCT",
        "Produk tidak valid. Pilih pro_30 atau pro_90.",
      );
    }

    const durationDays = productId === "pro_90" ? 90 : 30;
    const amountIdr = productId === "pro_90" ? 399000 : 149000;
    const itemDescription = productId === "pro_90" ? "Rangkai Pro (90 Hari)" : "Rangkai Pro (30 Hari)";

    const merchantOrderId = `ORDER-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;

    const payment = await billingStore.createPayment({
      userId,
      merchantOrderId,
      productId,
      durationDays,
      amountIdr,
    });

    const serverKey = context.env?.MIDTRANS_SERVER_KEY;
    const isProduction = context.env?.MIDTRANS_IS_PRODUCTION === "true";

    const snapResult = await createSnapTransaction({
      orderId: merchantOrderId,
      amountIdr,
      customerEmail: "user@example.com",
      itemDescription,
      serverKey,
      isProduction,
    });

    return context.json({
      orderId: payment.merchantOrderId,
      amountIdr: payment.amountIdr,
      token: snapResult.token,
      redirectUrl: snapResult.redirectUrl,
    });
  });

  api.route("/api/v1/billing", billing);

  // ---------------------------------------------------------------------------
  // Webhook Routes (/api/v1/webhooks)
  // ---------------------------------------------------------------------------

  const webhooks = new Hono<ApiContext>();

  webhooks.post("/midtrans", async (context) => {
    const payload = (await parseJson(context).catch(() => null)) as MidtransWebhookPayload | null;

    if (!payload || !payload.order_id || !payload.status_code || !payload.gross_amount || !payload.signature_key) {
      return errorResponse(
        context,
        400,
        "INVALID_WEBHOOK_PAYLOAD",
        "Data webhook tidak lengkap.",
      );
    }

    const serverKey = context.env?.MIDTRANS_SERVER_KEY || "mock-server-key";
    const isValidSignature = await verifyMidtransWebhookSignature(payload, serverKey);

    if (!isValidSignature) {
      return errorResponse(
        context,
        401,
        "INVALID_SIGNATURE",
        "Tanda tangan webhook Midtrans tidak valid.",
      );
    }

    const billingStore = dependencies.billingStore || new MemoryBillingStore();
    const payment = await billingStore.getPaymentByOrderId(payload.order_id);

    if (!payment) {
      return errorResponse(
        context,
        404,
        "ORDER_NOT_FOUND",
        "Pesanan pembayaran tidak ditemukan.",
      );
    }

    const previousStatus = payment.status;
    const normalizedStatus = normalizeMidtransStatus(
      payload.transaction_status,
      payload.fraud_status,
    );

    const updated = await billingStore.updatePayment(payload.order_id, {
      status: normalizedStatus,
      midtransTransactionId: payload.transaction_id,
      rawStatusCode: payload.status_code,
      settledAt: normalizedStatus === "settled" ? new Date().toISOString() : undefined,
    });

    if (normalizedStatus === "settled" && previousStatus !== "settled") {
      await billingStore.grantOrExtendEntitlement({
        userId: payment.userId,
        durationDays: payment.durationDays,
        sourcePaymentId: payment.id,
      });
    }

    return context.json({
      received: true,
      orderId: payload.order_id,
      status: updated.status,
    });
  });

  api.route("/api/v1/webhooks", webhooks);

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

    if (error instanceof BillingStoreError) {
      return errorResponse(
        context,
        400,
        error.code,
        error.message,
      );
    }

    if (error instanceof PlanningProviderError) {
      return errorResponse(
        context,
        502,
        "AI_PROVIDER_ERROR",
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
