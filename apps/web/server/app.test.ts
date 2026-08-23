import {
  ENTITLEMENTS,
  type CreateProjectInput,
  type Project,
  type UpdateProjectInput,
} from "@rangkai/shared";
import { beforeEach, describe, expect, it } from "vitest";

import { createApi } from "./app";
import type { CreateProjectRecord, ProjectStore } from "./project-store";

const USER_ID = "271a583a-92ca-45d7-a1ab-e1bb9cb92065";
const PROJECT_ID = "4deec2d8-e83e-4c6e-974a-1918af52bba7";
const NOW = "2026-08-11T08:00:00.000Z";

class MemoryProjectStore implements ProjectStore {
  projects: Project[] = [];

  async list(ownerId: string) {
    return this.projects.filter((project) => project.ownerId === ownerId);
  }

  async countActive(ownerId: string) {
    return this.projects.filter(
      (project) =>
        project.ownerId === ownerId && project.status !== "archived",
    ).length;
  }

  async get(ownerId: string, projectId: string) {
    return (
      this.projects.find(
        (project) => project.ownerId === ownerId && project.id === projectId,
      ) ?? null
    );
  }

  async create(record: CreateProjectRecord) {
    const project: Project = {
      ...record,
      status: "draft",
      currentRevisionId: null,
      createdAt: NOW,
      updatedAt: NOW,
      archivedAt: null,
    };
    this.projects.push(project);
    return project;
  }

  async update(
    ownerId: string,
    projectId: string,
    input: UpdateProjectInput,
  ) {
    const project = await this.get(ownerId, projectId);
    if (!project) return null;
    Object.assign(project, input, { updatedAt: NOW });
    return project;
  }

  async archive(ownerId: string, projectId: string, archivedAt: string) {
    const project = await this.get(ownerId, projectId);
    if (!project || project.status === "archived") return null;
    Object.assign(project, {
      status: "archived" as const,
      archivedAt,
      updatedAt: archivedAt,
    });
    return project;
  }

  async restore(ownerId: string, projectId: string) {
    const project = await this.get(ownerId, projectId);
    if (!project || project.status !== "archived") return null;
    Object.assign(project, {
      status: "draft" as const,
      archivedAt: null,
      updatedAt: NOW,
    });
    return project;
  }
}

function jsonRequest(method: string, body?: object, token = "valid-token") {
  return {
    method,
    headers: {
      authorization: `Bearer ${token}`,
      ...(body ? { "content-type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  };
}

describe("Phase 1 project API", () => {
  let store: MemoryProjectStore;
  let app: ReturnType<typeof createApi>;

  beforeEach(() => {
    store = new MemoryProjectStore();
    app = createApi({
      authenticate: async (token) => {
        if (token !== "valid-token") throw new Error("invalid token");
        return { userId: USER_ID, store };
      },
      createId: () => PROJECT_ID,
      now: () => NOW,
    });
  });

  it("keeps health public and rejects unauthenticated project access", async () => {
    expect((await app.request("/api/v1/health")).status).toBe(200);

    const response = await app.request("/api/v1/projects");
    const payload = await response.json();
    expect(response.status).toBe(401);
    expect(payload).toMatchObject({
      error: {
        code: "UNAUTHORIZED",
        message: "Sesi tidak valid. Silakan masuk kembali.",
      },
    });
    expect(payload.error.requestId).toEqual(expect.any(String));
  });

  it("rejects unknown create fields with the stable error envelope", async () => {
    const response = await app.request(
      "/api/v1/projects",
      jsonRequest("POST", {
        name: "Kasir Kedai",
        subtype: "ecommerce_pos",
        plan: "pro",
      }),
    );
    const payload = await response.json();
    expect(response.status).toBe(400);
    expect(payload.error.code).toBe("VALIDATION_ERROR");
    expect(payload.error.details).toEqual(expect.any(Object));
  });

  it("creates, lists, reads, updates, archives, and restores an owned project", async () => {
    const createInput: CreateProjectInput = {
      name: "Kasir Kedai",
      subtype: "ecommerce_pos",
      planningDepth: "standard",
      engineeringStyle: "balanced",
      outputLanguage: "id",
    };
    const createdResponse = await app.request(
      "/api/v1/projects",
      jsonRequest("POST", createInput),
    );
    const created = await createdResponse.json();
    expect(createdResponse.status).toBe(201);
    expect(created.project).toMatchObject({
      id: PROJECT_ID,
      name: "Kasir Kedai",
      slug: "kasir-kedai-4deec2d8",
      status: "draft",
    });

    const listResponse = await app.request(
      "/api/v1/projects",
      jsonRequest("GET"),
    );
    expect(await listResponse.json()).toMatchObject({
      activeCount: 1,
      activeLimit: ENTITLEMENTS.BASIC_ACTIVE_PROJECTS_LIMIT,
      projects: [{ id: PROJECT_ID }],
    });

    const readResponse = await app.request(
      `/api/v1/projects/${PROJECT_ID}`,
      jsonRequest("GET"),
    );
    expect((await readResponse.json()).project.id).toBe(PROJECT_ID);

    const updateResponse = await app.request(
      `/api/v1/projects/${PROJECT_ID}`,
      jsonRequest("PATCH", { name: "Kasir Ringkas" }),
    );
    expect((await updateResponse.json()).project.name).toBe("Kasir Ringkas");

    const archiveResponse = await app.request(
      `/api/v1/projects/${PROJECT_ID}`,
      jsonRequest("DELETE"),
    );
    expect((await archiveResponse.json()).project.status).toBe("archived");

    const restoreResponse = await app.request(
      `/api/v1/projects/${PROJECT_ID}/restore`,
      jsonRequest("POST"),
    );
    expect((await restoreResponse.json()).project.status).toBe("draft");
  });

  it("returns PROJECT_LIMIT_REACHED before creating a fourth active project", async () => {
    store.projects = Array.from({ length: 3 }, (_, index) => ({
      id: `00000000-0000-4000-8000-00000000000${index}`,
      ownerId: USER_ID,
      name: `Project ${index + 1}`,
      slug: `project-${index + 1}`,
      subtype: "custom" as const,
      status: "draft" as const,
      planningDepth: "standard" as const,
      engineeringStyle: "balanced" as const,
      outputLanguage: "id" as const,
      currentRevisionId: null,
      createdAt: NOW,
      updatedAt: NOW,
      archivedAt: null,
    }));

    const response = await app.request(
      "/api/v1/projects",
      jsonRequest("POST", { name: "Keempat", subtype: "custom" }),
    );
    const payload = await response.json();
    expect(response.status).toBe(409);
    expect(payload.error.code).toBe("PROJECT_LIMIT_REACHED");
    expect(payload.error.message).toBe(
      "Akun Basic dapat menyimpan maksimal 3 project aktif.",
    );
    expect(store.projects).toHaveLength(3);
  });

  it("does not reveal a project owned by another user", async () => {
    store.projects.push({
      id: PROJECT_ID,
      ownerId: "00000000-0000-4000-8000-000000000099",
      name: "Milik orang lain",
      slug: "milik-orang-lain",
      subtype: "custom",
      status: "draft",
      planningDepth: "standard",
      engineeringStyle: "balanced",
      outputLanguage: "id",
      currentRevisionId: null,
      createdAt: NOW,
      updatedAt: NOW,
      archivedAt: null,
    });

    const response = await app.request(
      `/api/v1/projects/${PROJECT_ID}`,
      jsonRequest("GET"),
    );
    expect(response.status).toBe(404);
    expect((await response.json()).error.code).toBe("PROJECT_NOT_FOUND");
  });
});
