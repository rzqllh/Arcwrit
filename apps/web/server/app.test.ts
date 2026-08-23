import {
  ENTITLEMENTS,
  type CreateProjectInput,
  type Project,
  type UpdateProjectInput,
} from "@rangkai/shared";
import { beforeEach, describe, expect, it } from "vitest";

import { createApi } from "./app";
import type { CreateProjectRecord, ProjectStore } from "./project-store";
import { MemoryPlanningSessionStore } from "./planning-store";
import { MemoryRevisionStore } from "./revision-store";
import { MemoryUsageStore } from "./usage-store";
import { MemoryCredentialStore } from "./credential-store";
import type { PlanningProvider } from "./ai/provider";
import { MockPlanningProvider } from "./ai/provider";
import { ideaNormalizationOutputSchema } from "@rangkai/shared";


const USER_ID = "271a583a-92ca-45d7-a1ab-e1bb9cb92065";
const OTHER_USER_ID = "99999999-9999-4999-9999-999999999999";
const PROJECT_ID = "4deec2d8-e83e-4c6e-974a-1918af52bba7";
const NOW = "2026-08-11T08:00:00.000Z";

// ---------------------------------------------------------------------------
// Shared test doubles
// ---------------------------------------------------------------------------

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

function makeNormalizationOutput(overrides: Partial<ReturnType<typeof ideaNormalizationOutputSchema.parse>> = {}) {
  const nodeId = "a0000000-0000-4000-8000-000000000001";
  return {
    normalizedTitle: "AI Code Reviewer",
    summary: "Automated code review for GitHub PRs",
    targetUser: "Dev teams",
    primaryProblem: "Slow manual reviews",
    suggestedSubtype: "saas_web" as const,
    initialNodes: [
      {
        id: nodeId,
        title: "AI Code Reviewer",
        type: "product" as const,
        decisionState: "assumed" as const,
        priority: "must" as const,
        deliveryPhase: "MVP",
        parentId: null,
        dependencyIds: [],
        sourceAnswerIds: [],
        visibility: "basic" as const,
        createdAt: NOW,
        updatedAt: NOW,
      },
    ],
    initialDependencies: [],
    firstQuestion: {
      id: "q_target",
      topic: "problem_user",
      prompt: "Who is the primary user?",
      whyItMatters: "Shapes the whole product",
      answerType: "text" as const,
      options: [],
      allowSkip: false,
    },
    readiness: {
      overall: 0.15,
      readyForGeneration: false,
      dimensions: [],
      criticalGaps: ["problem_user", "scope_boundary"],
      unresolvedCount: 4,
    },
    ...overrides,
  };
}

function makeQuestionSelectionOutput(nextQuestion: ReturnType<typeof makeNormalizationOutput>["firstQuestion"] | null = null) {
  return {
    readiness: {
      overall: 0.35,
      readyForGeneration: false,
      dimensions: [],
      criticalGaps: ["scope_boundary"],
      unresolvedCount: 3,
    },
    criticalGaps: ["scope_boundary"],
    contradictions: [],
    nextQuestion,
    blueprintPatch: [],
    unresolvedAdditions: [],
  };
}

// ---------------------------------------------------------------------------
// P1: Project API (unchanged — regression guard)
// ---------------------------------------------------------------------------

describe("Phase 1 project API", () => {
  let store: MemoryProjectStore;
  let app: ReturnType<typeof createApi>;

  beforeEach(() => {
    store = new MemoryProjectStore();
    app = createApi({
      authenticate: async (token) => {
        if (token !== "valid-token") throw new Error("invalid token");
        return {
          userId: USER_ID,
          store,
          planningStore: new MemoryPlanningSessionStore(),
          revisionStore: new MemoryRevisionStore(),
        };
      },
      createId: () => PROJECT_ID,
      now: () => NOW,
      planningProvider: new MockPlanningProvider(makeNormalizationOutput()),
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

// ---------------------------------------------------------------------------
// P2-04: Planning session API
// ---------------------------------------------------------------------------

describe("Phase 2 planning session API", () => {
  let projectStore: MemoryProjectStore;
  let planningStore: MemoryPlanningSessionStore;
  let revisionStore: MemoryRevisionStore;
  let usageStore: MemoryUsageStore;
  let credentialStore: MemoryCredentialStore;
  let app: ReturnType<typeof createApi>;

  function makeApp(provider: PlanningProvider = new MockPlanningProvider(makeNormalizationOutput())) {
    app = createApi({
      authenticate: async (token) => {
        if (token !== "valid-token") throw new Error("invalid token");
        return {
          userId: USER_ID,
          store: projectStore,
          planningStore,
          revisionStore,
          usageStore,
          credentialStore,
        };
      },
      createId: () => PROJECT_ID,
      now: () => NOW,
      planningProvider: provider,
      usageStore,
      credentialStore,
    });
  }

  beforeEach(() => {
    projectStore = new MemoryProjectStore();
    planningStore = new MemoryPlanningSessionStore();
    revisionStore = new MemoryRevisionStore();
    usageStore = new MemoryUsageStore();
    credentialStore = new MemoryCredentialStore();
    // Seed an owned project
    projectStore.projects.push({
      id: PROJECT_ID,
      ownerId: USER_ID,
      name: "Test Project",
      slug: "test-project",
      subtype: "saas_web",
      status: "draft",
      planningDepth: "standard",
      engineeringStyle: "balanced",
      outputLanguage: "id",
      currentRevisionId: null,
      createdAt: NOW,
      updatedAt: NOW,
      archivedAt: null,
    });
    makeApp();
  });

  // --- POST /api/v1/projects/:id/planning-sessions ---

  it("POST /planning-sessions: rejects unauthenticated requests with 401", async () => {
    const response = await app.request(
      `/api/v1/projects/${PROJECT_ID}/planning-sessions`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ idea: "Some idea" }),
      },
    );
    expect(response.status).toBe(401);
  });

  it("POST /planning-sessions: rejects missing idea field with 400", async () => {
    const response = await app.request(
      `/api/v1/projects/${PROJECT_ID}/planning-sessions`,
      jsonRequest("POST", {}),
    );
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("VALIDATION_ERROR");
  });

  it("POST /planning-sessions: rejects non-owned project with 404", async () => {
    const response = await app.request(
      "/api/v1/projects/00000000-0000-4000-8000-000000000099/planning-sessions",
      jsonRequest("POST", { idea: "Some idea" }),
    );
    expect(response.status).toBe(404);
    expect((await response.json()).error.code).toBe("PROJECT_NOT_FOUND");
  });

  it("POST /planning-sessions: creates session and returns PlanningSessionDetailResponse (201)", async () => {
    const response = await app.request(
      `/api/v1/projects/${PROJECT_ID}/planning-sessions`,
      jsonRequest("POST", { idea: "AI Code Reviewer for GitHub PRs" }),
    );
    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.session).toBeDefined();
    expect(body.session.status).toBe("active");
    expect(body.session.ideaText).toBe("AI Code Reviewer for GitHub PRs");
    expect(body.session.currentQuestion?.id).toBe("q_target");
    expect(body.answersHistory).toEqual([]);
  });

  // --- GET /api/v1/planning-sessions/:id ---

  it("GET /planning-sessions/:id: rejects unauthenticated", async () => {
    const response = await app.request(
      "/api/v1/planning-sessions/00000000-0000-4000-8000-000000000001",
      { method: "GET" },
    );
    expect(response.status).toBe(401);
  });

  it("GET /planning-sessions/:id: returns 404 for unknown session", async () => {
    const response = await app.request(
      "/api/v1/planning-sessions/00000000-0000-4000-8000-000000000001",
      jsonRequest("GET"),
    );
    expect(response.status).toBe(404);
    expect((await response.json()).error.code).toBe("SESSION_NOT_FOUND");
  });

  it("GET /planning-sessions/:id: returns session for owner", async () => {
    // Create via POST first
    const postResponse = await app.request(
      `/api/v1/projects/${PROJECT_ID}/planning-sessions`,
      jsonRequest("POST", { idea: "POS for Cafe" }),
    );
    const { session } = await postResponse.json();

    const getResponse = await app.request(
      `/api/v1/planning-sessions/${session.id}`,
      jsonRequest("GET"),
    );
    expect(getResponse.status).toBe(200);
    expect((await getResponse.json()).session.id).toBe(session.id);
  });

  it("GET /planning-sessions/:id: returns 404 for session owned by other user", async () => {
    // Create a session for OTHER_USER_ID in planningStore directly
    const session = await planningStore.createSession({
      projectId: PROJECT_ID,
      ownerId: OTHER_USER_ID,
      ideaText: "Other user idea",
      normalizedContext: {},
      initialBlueprint: { nodes: [], dependencies: [] },
      currentQuestion: null,
    });

    const getResponse = await app.request(
      `/api/v1/planning-sessions/${session.id}`,
      jsonRequest("GET"),
    );
    expect(getResponse.status).toBe(404);
  });

  // --- POST /api/v1/planning-sessions/:id/answers ---

  it("POST /answers: rejects missing fields with 400", async () => {
    const postResponse = await app.request(
      `/api/v1/projects/${PROJECT_ID}/planning-sessions`,
      jsonRequest("POST", { idea: "Some idea" }),
    );
    const { session } = await postResponse.json();

    const response = await app.request(
      `/api/v1/planning-sessions/${session.id}/answers`,
      jsonRequest("POST", { questionId: "q_target" }), // missing answer + decisionState
    );
    expect(response.status).toBe(400);
  });

  it("POST /answers: saves answer and returns updated session", async () => {
    const postResponse = await app.request(
      `/api/v1/projects/${PROJECT_ID}/planning-sessions`,
      jsonRequest("POST", { idea: "Some idea" }),
    );
    const { session } = await postResponse.json();

    const nextQuestion = {
      id: "q_scope",
      topic: "scope_boundary",
      prompt: "Scope?",
      whyItMatters: "MVP boundary",
      answerType: "text" as const,
      options: [],
      allowSkip: true,
    };
    // Build new app with a provider that returns question-selection output
    const answerApp = createApi({
      authenticate: async (token) => {
        if (token !== "valid-token") throw new Error("invalid token");
        return { userId: USER_ID, store: projectStore, planningStore, revisionStore };
      },
      createId: () => PROJECT_ID,
      now: () => NOW,
      planningProvider: new MockPlanningProvider(makeQuestionSelectionOutput(nextQuestion)),
    });

    const answerResponse = await answerApp.request(
      `/api/v1/planning-sessions/${session.id}/answers`,
      jsonRequest("POST", {
        questionId: "q_target",
        answer: { customText: "Dev teams using GitHub" },
        decisionState: "confirmed",
      }),
    );
    expect(answerResponse.status).toBe(200);
    const body = await answerResponse.json();
    expect(body.session).toBeDefined();
    expect(body.answersHistory).toHaveLength(1);
    expect(body.answersHistory[0].questionId).toBe("q_target");
    expect(body.session.questionsAsked).toBe(1);
  });

  it("POST /answers: returns 404 for session owned by other user", async () => {
    const otherSession = await planningStore.createSession({
      projectId: PROJECT_ID,
      ownerId: "00000000-0000-4000-8000-000000000099",
      ideaText: "Other idea",
      normalizedContext: {},
      initialBlueprint: { nodes: [], dependencies: [] },
      currentQuestion: null,
    });

    const response = await app.request(
      `/api/v1/planning-sessions/${otherSession.id}/answers`,
      jsonRequest("POST", {
        questionId: "q_x",
        answer: { customText: "hack" },
        decisionState: "confirmed",
      }),
    );
    expect(response.status).toBe(404);
  });

  it("POST /answers: returns 409 when session is completed", async () => {
    // Create and manually complete session
    const postResponse = await app.request(
      `/api/v1/projects/${PROJECT_ID}/planning-sessions`,
      jsonRequest("POST", { idea: "Completed idea" }),
    );
    const { session } = await postResponse.json();

    // Transition to ready → finalizing → completed
    await planningStore.updateSessionStatus(session.id, USER_ID, "ready");
    await planningStore.updateSessionStatus(session.id, USER_ID, "finalizing");
    await planningStore.updateSessionStatus(session.id, USER_ID, "completed");

    const response = await app.request(
      `/api/v1/planning-sessions/${session.id}/answers`,
      jsonRequest("POST", {
        questionId: "q_x",
        answer: { customText: "late answer" },
        decisionState: "confirmed",
      }),
    );
    expect(response.status).toBe(409);
    expect((await response.json()).error.code).toBe("SESSION_NOT_ACTIVE");
  });

  // --- POST /api/v1/planning-sessions/:id/review ---

  it("POST /review: returns readiness and summary", async () => {
    const postResponse = await app.request(
      `/api/v1/projects/${PROJECT_ID}/planning-sessions`,
      jsonRequest("POST", { idea: "Some idea" }),
    );
    const { session } = await postResponse.json();

    const reviewResponse = await app.request(
      `/api/v1/planning-sessions/${session.id}/review`,
      jsonRequest("POST"),
    );
    expect(reviewResponse.status).toBe(200);
    const body = await reviewResponse.json();
    expect(body.readiness).toBeDefined();
    expect(body.readiness.overall).toBeTypeOf("number");
    expect(body.unresolved).toBeInstanceOf(Array);
    expect(body.summary).toBeTypeOf("string");
  });

  it("POST /review: returns 404 for session owned by other user", async () => {
    const otherSession = await planningStore.createSession({
      projectId: PROJECT_ID,
      ownerId: "00000000-0000-4000-8000-000000000099",
      ideaText: "Other",
      normalizedContext: {},
      initialBlueprint: { nodes: [], dependencies: [] },
      currentQuestion: null,
    });

    const response = await app.request(
      `/api/v1/planning-sessions/${otherSession.id}/review`,
      jsonRequest("POST"),
    );
    expect(response.status).toBe(404);
  });

  // --- PATCH /api/v1/projects/:id/blueprint ---

  it("PATCH /blueprint: applies valid patch ops and returns updated blueprint", async () => {
    // First create a session to get the initial blueprint into the store
    const postResponse = await app.request(
      `/api/v1/projects/${PROJECT_ID}/planning-sessions`,
      jsonRequest("POST", { idea: "Some idea" }),
    );
    const { session } = await postResponse.json();
    const nodeId = session.currentBlueprint?.nodes[0]?.id;

    const patchResponse = await app.request(
      `/api/v1/projects/${PROJECT_ID}/blueprint`,
      jsonRequest("PATCH", {
        sessionId: session.id,
        operations: nodeId
          ? [{ op: "updateNode", nodeId, changes: { title: "Updated Title" } }]
          : [],
      }),
    );
    expect(patchResponse.status).toBe(200);
    const body = await patchResponse.json();
    expect(body.blueprint).toBeDefined();
  });

  it("PATCH /blueprint: returns 400 for invalid patch operations", async () => {
    const postResponse = await app.request(
      `/api/v1/projects/${PROJECT_ID}/planning-sessions`,
      jsonRequest("POST", { idea: "Some idea" }),
    );
    const { session } = await postResponse.json();

    const patchResponse = await app.request(
      `/api/v1/projects/${PROJECT_ID}/blueprint`,
      jsonRequest("PATCH", {
        sessionId: session.id,
        operations: [{ op: "unknownOp" }], // invalid op
      }),
    );
    expect(patchResponse.status).toBe(400);
  });

  it("PATCH /blueprint: rejects non-owned project", async () => {
    const response = await app.request(
      "/api/v1/projects/00000000-0000-4000-8000-000000000099/blueprint",
      jsonRequest("PATCH", {
        sessionId: "00000000-0000-4000-8000-000000000001",
        operations: [],
      }),
    );
    expect(response.status).toBe(404);
  });

  // --- Phase 3: Finalize, Pack & Exports ---

  it("POST /finalize: compiles canonical build pack and saves revision", async () => {
    const postResponse = await app.request(
      `/api/v1/projects/${PROJECT_ID}/planning-sessions`,
      jsonRequest("POST", { idea: "POS kedai kopi" }),
    );
    const { session } = await postResponse.json();

    const finalizeRes = await app.request(
      `/api/v1/planning-sessions/${session.id}/finalize`,
      jsonRequest("POST"),
    );

    expect(finalizeRes.status).toBe(200);
    const finalizeBody = await finalizeRes.json();
    expect(finalizeBody.pack).toBeDefined();
    expect(finalizeBody.revisionNumber).toBe(1);

    // Read back via GET /projects/:id/pack
    const packRes = await app.request(
      `/api/v1/projects/${PROJECT_ID}/pack`,
      jsonRequest("GET"),
    );
    expect(packRes.status).toBe(200);
    const packBody = await packRes.json();
    expect(packBody.pack.meta.packLevel).toBe("basic");
    expect(packBody.revisionNumber).toBe(1);
  });

  it("POST /exports: renders markdown, adapter, and zip exports", async () => {
    const postResponse = await app.request(
      `/api/v1/projects/${PROJECT_ID}/planning-sessions`,
      jsonRequest("POST", { idea: "POS kedai kopi" }),
    );
    const { session } = await postResponse.json();

    await app.request(
      `/api/v1/planning-sessions/${session.id}/finalize`,
      jsonRequest("POST"),
    );

    // 1. Export markdown
    const mdRes = await app.request(
      `/api/v1/projects/${PROJECT_ID}/exports`,
      jsonRequest("POST", { format: "markdown" }),
    );
    expect(mdRes.status).toBe(200);
    const mdBody = await mdRes.json();
    expect(mdBody.filename).toContain(".md");
    expect(mdBody.content).toContain("# Build Pack");

    // 2. Export adapter (Codex)
    const codexRes = await app.request(
      `/api/v1/projects/${PROJECT_ID}/exports`,
      jsonRequest("POST", { format: "adapter", adapter: "codex" }),
    );
    expect(codexRes.status).toBe(200);
    const codexBody = await codexRes.json();
    expect(codexBody.filename).toBe("AGENTS.md");
    expect(codexBody.content).toContain("# AGENTS.md");

    // 3. Export ZIP
    const zipRes = await app.request(
      `/api/v1/projects/${PROJECT_ID}/exports`,
      jsonRequest("POST", { format: "zip", adapter: "gemini" }),
    );
    expect(zipRes.status).toBe(200);
    const zipBody = await zipRes.json();
    expect(zipBody.filename).toContain(".zip");
    expect(zipBody.files.length).toBeGreaterThan(0);
    expect(zipBody.base64).toBeDefined();
  });

  describe("Phase 4: Usage Ledger, BYOK & Settings API", () => {
    it("GET /settings/usage: returns user credit summary", async () => {
      const res = await app.request("/api/v1/settings/usage", jsonRequest("GET"));
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.summary).toBeDefined();
      expect(body.summary.plan).toBe("basic");
      expect(body.summary.lifetimeBasicPacksRemaining).toBeGreaterThanOrEqual(0);
    });

    it("PUT, GET, DELETE /settings/ai-credentials: saves encrypted key and returns masked metadata", async () => {
      // 1. Validate endpoint
      const valRes = await app.request(
        "/api/v1/settings/ai-credentials/gemini/validate",
        jsonRequest("POST", { apiKey: "AIzaSyD-valid-test-key-1234" }),
      );
      expect(valRes.status).toBe(200);
      const valBody = await valRes.json();
      expect(valBody.valid).toBe(true);

      // 2. PUT: Save encrypted key
      const putRes = await app.request(
        "/api/v1/settings/ai-credentials/gemini",
        jsonRequest("PUT", { apiKey: "AIzaSyD-valid-test-key-1234" }),
      );
      expect(putRes.status).toBe(200);
      const putBody = await putRes.json();
      expect(putBody.credential.provider).toBe("gemini");
      expect(putBody.credential.lastFour).toBe("1234");
      expect(putBody.credential.ciphertext).toBeUndefined(); // NEVER returned!

      // 3. GET: List metadata
      const getRes = await app.request(
        "/api/v1/settings/ai-credentials",
        jsonRequest("GET"),
      );
      expect(getRes.status).toBe(200);
      const getBody = await getRes.json();
      expect(getBody.credentials.length).toBe(1);
      expect(getBody.credentials[0].lastFour).toBe("1234");

      // 4. DELETE: Remove key
      const delRes = await app.request(
        "/api/v1/settings/ai-credentials/gemini",
        jsonRequest("DELETE"),
      );
      expect(delRes.status).toBe(200);

      const getAfterDel = await app.request(
        "/api/v1/settings/ai-credentials",
        jsonRequest("GET"),
      );
      const getAfterDelBody = await getAfterDel.json();
      expect(getAfterDelBody.credentials.length).toBe(0);
    });
  });
});
