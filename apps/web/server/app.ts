import {
  ENTITLEMENTS,
  canCreateProject,
  createProjectInputSchema,
  manualBlueprintPatchInputSchema,
  startPlanningSessionInputSchema,
  updateProjectInputSchema,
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

interface AuthenticatedRequest {
  store: ProjectStore;
  planningStore: PlanningSessionStore;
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
}

interface ApiContext {
  Bindings: ApiEnvironment;
  Variables: {
    requestId: string;
    store: ProjectStore;
    planningStore: PlanningSessionStore;
    userId: string;
  };
}

type ErrorStatus = 400 | 401 | 404 | 409 | 500;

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
    if (!canCreateProject(await store.countActive(userId), "basic")) {
      return errorResponse(
        context,
        409,
        "PROJECT_LIMIT_REACHED",
        "Akun Basic dapat menyimpan maksimal 3 project aktif.",
      );
    }

    const id = dependencies.createId();
    const project = await store.create({
      ...payload.data,
      id,
      ownerId: userId,
      slug: createSlug(payload.data.name, id),
    });

    return context.json({ project }, 201);
  });

  projects.get("/:projectId", async (context) => {
    const project = await context
      .get("store")
      .get(context.get("userId"), context.req.param("projectId"));
    return project ? context.json({ project }) : projectNotFound(context);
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
        "Data project belum valid.",
        payload.error.flatten(),
      );
    }

    const project = await context
      .get("store")
      .update(
        context.get("userId"),
        context.req.param("projectId"),
        payload.data,
      );
    return project ? context.json({ project }) : projectNotFound(context);
  });

  projects.delete("/:projectId", async (context) => {
    const store = context.get("store");
    const userId = context.get("userId");
    const projectId = context.req.param("projectId");
    const existing = await store.get(userId, projectId);
    if (!existing) return projectNotFound(context);
    if (existing.status === "archived") {
      return context.json({ project: existing });
    }

    const project = await store.archive(userId, projectId, dependencies.now());
    return project ? context.json({ project }) : projectNotFound(context);
  });

  projects.post("/:projectId/restore", async (context) => {
    const store = context.get("store");
    const userId = context.get("userId");
    const projectId = context.req.param("projectId");
    const existing = await store.get(userId, projectId);
    if (!existing) return projectNotFound(context);
    if (existing.status !== "archived") {
      return context.json({ project: existing });
    }
    if (!canCreateProject(await store.countActive(userId), "basic")) {
      return errorResponse(
        context,
        409,
        "PROJECT_LIMIT_REACHED",
        "Akun Basic dapat menyimpan maksimal 3 project aktif.",
      );
    }

    const project = await store.restore(userId, projectId);
    return project ? context.json({ project }) : projectNotFound(context);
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
    const store = context.get("store");
    const userId = context.get("userId");
    const projectId = context.req.param("projectId");
    const project = await store.get(userId, projectId);
    if (!project) return projectNotFound(context);

    const payload = manualBlueprintPatchInputSchema.safeParse(
      await parseJson(context),
    );
    if (!payload.success) {
      return errorResponse(
        context,
        400,
        "VALIDATION_ERROR",
        "Data blueprint patch belum valid.",
        payload.error.flatten(),
      );
    }

    try {
      const service = getPlanningService(context);
      const blueprint = await service.applyManualPatch(
        payload.data.sessionId,
        userId,
        payload.data.operations,
      );
      return context.json({ blueprint });
    } catch (err) {
      if (
        err instanceof PlanningServiceError &&
        err.code === "SESSION_NOT_FOUND"
      ) {
        return sessionNotFound(context);
      }
      return errorResponse(
        context,
        400,
        "VALIDATION_ERROR",
        err instanceof Error
          ? err.message
          : "Gagal menerapkan blueprint patch.",
      );
    }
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
    const body = await parseJson(context);
    const service = getPlanningService(context);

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

  api.route("/api/v1/planning-sessions", planningSessions);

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
