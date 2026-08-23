import {
  ENTITLEMENTS,
  canCreateProject,
  createProjectInputSchema,
  updateProjectInputSchema,
  type Project,
} from "@rangkai/shared";
import { Hono, type Context } from "hono";
import { secureHeaders } from "hono/secure-headers";

import type { ApiEnvironment } from "./auth";
import {
  ProjectStoreError,
  type ProjectStore,
} from "./project-store";

interface AuthenticatedRequest {
  store: ProjectStore;
  userId: string;
}

export interface ApiDependencies {
  authenticate(
    token: string,
    environment: ApiEnvironment,
  ): Promise<AuthenticatedRequest>;
  createId(): string;
  now(): string;
}

interface ApiContext {
  Bindings: ApiEnvironment;
  Variables: {
    requestId: string;
    store: ProjectStore;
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

  const projects = new Hono<ApiContext>();
  projects.use("*", async (context, next) => {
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
  });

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

  api.route("/api/v1/projects", projects);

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
