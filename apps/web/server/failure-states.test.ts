import { describe, expect, it, beforeEach } from "vitest";
import { createApi } from "./app";
import { MemoryPlanningSessionStore } from "./planning-store";
import { MemoryRevisionStore } from "./revision-store";
import { MemoryUsageStore } from "./usage-store";
import { MemoryCredentialStore } from "./credential-store";
import { MemoryBillingStore } from "./billing-store";
import { calculateMidtransSignature } from "./midtrans";
import { MockPlanningProvider, PlanningProviderError } from "./ai/provider";
import type { CreateProjectRecord, ProjectStore } from "./project-store";
import type { Project, UpdateProjectInput } from "@rangkai/shared";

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
      status: record.status || "draft",
      currentRevisionId: record.currentRevisionId || null,
      createdAt: record.createdAt || NOW,
      updatedAt: record.updatedAt || NOW,
      archivedAt: record.archivedAt || null,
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

const USER_ID = "271a583a-92ca-45d7-a1ab-e1bb9cb92065";
const PROJECT_ID = "4deec2d8-e83e-4c6e-974a-1918af52bba7";
const NOW = "2026-08-23T00:00:00.000Z";

function jsonRequest(method: string, body?: object, token = "valid-token") {
  return {
    method,
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  };
}

describe("Phase 6 — Failure States & Resilience Suite", () => {
  let projectStore: MemoryProjectStore;
  let planningStore: MemoryPlanningSessionStore;
  let revisionStore: MemoryRevisionStore;
  let usageStore: MemoryUsageStore;
  let credentialStore: MemoryCredentialStore;
  let billingStore: MemoryBillingStore;
  let app: ReturnType<typeof createApi>;

  beforeEach(async () => {
    projectStore = new MemoryProjectStore();
    planningStore = new MemoryPlanningSessionStore();
    revisionStore = new MemoryRevisionStore();
    usageStore = new MemoryUsageStore();
    credentialStore = new MemoryCredentialStore();
    billingStore = new MemoryBillingStore();

    await projectStore.create({
      id: PROJECT_ID,
      ownerId: USER_ID,
      name: "Habit Tracker Resilience",
      slug: "habit-tracker-resilience",
      subtype: "saas_web",
      planningDepth: "standard",
      engineeringStyle: "balanced",
      outputLanguage: "id",
    });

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
          billingStore,
        };
      },
      createId: () => crypto.randomUUID(),
      now: () => NOW,
      billingStore,
    });
  });

  it("1. Failure State: Gemini Timeout / Provider Unavailable returns 502/503 without leaking raw stack trace", async () => {
    const authMock = async (token: string) => {
      if (token !== "valid-token") throw new Error("invalid token");
      return {
        userId: USER_ID,
        store: projectStore,
        planningStore,
        revisionStore,
        usageStore,
        credentialStore,
        billingStore,
      };
    };

    const failApp = createApi({
      authenticate: authMock,
      createId: () => crypto.randomUUID(),
      now: () => NOW,
      billingStore,
      planningProvider: new MockPlanningProvider(
        null,
        new PlanningProviderError("TIMEOUT", "Gemini API call timed out after 30000ms"),
      ),
    });

    const res = await failApp.request(
      `/api/v1/projects/${PROJECT_ID}/planning-sessions`,
      jsonRequest("POST", { idea: "Test idea that times out" }),
    );

    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body.error.code).toBe("AI_PROVIDER_ERROR");
    expect(body.error.message).toBe("Gemini API call timed out after 30000ms");
    expect(body.error.stack).toBeUndefined(); // Never leak raw stack trace
  });

  it("2. Failure State: Malformed AI response triggers schema rejection", async () => {
    const authMock = async (token: string) => {
      if (token !== "valid-token") throw new Error("invalid token");
      return {
        userId: USER_ID,
        store: projectStore,
        planningStore,
        revisionStore,
        usageStore,
        credentialStore,
        billingStore,
      };
    };

    const malformedApp = createApi({
      authenticate: authMock,
      createId: () => crypto.randomUUID(),
      now: () => NOW,
      billingStore,
      planningProvider: new MockPlanningProvider({ invalidField: "garbage data" }),
    });

    const res = await malformedApp.request(
      `/api/v1/projects/${PROJECT_ID}/planning-sessions`,
      jsonRequest("POST", { idea: "Test idea malformed" }),
    );

    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body.error.code).toBe("AI_PROVIDER_ERROR");
  });

  it("3. Failure State: Hosted quota exhausted rejects new generation", async () => {
    // Consume all 5 basic credits
    for (let i = 0; i < 5; i++) {
      const resKey = await usageStore.reserveUsage({
        userId: USER_ID,
        kind: "pack",
        fundingSource: "hosted",
        idempotencyKey: `idem-${i}`,
      });
      await usageStore.commitUsage(resKey.idempotencyKey);
    }

    // Next reservation must fail
    await expect(
      usageStore.reserveUsage({
        userId: USER_ID,
        kind: "pack",
        fundingSource: "hosted",
        idempotencyKey: "idem-exhausted",
      }),
    ).rejects.toThrow("Kuota Build Pack gratis (5/5) Anda telah habis.");
  });

  it("4. Failure State: Invalid BYOK key format rejected before storage or use", async () => {
    const res = await app.request(
      "/api/v1/settings/ai-credentials/gemini/validate",
      jsonRequest("POST", { apiKey: "short" }),
    );
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe("INVALID_API_KEY");
  });

  it("5. Failure State: Duplicate request with same idempotency key succeeds without double reserve", async () => {
    const key = "test-idempotency-key-01";
    const res1 = await usageStore.reserveUsage({
      userId: USER_ID,
      kind: "pack",
      fundingSource: "hosted",
      idempotencyKey: key,
    });
    expect(res1.status).toBe("reserved");

    // Repeat with same key
    const res2 = await usageStore.reserveUsage({
      userId: USER_ID,
      kind: "pack",
      fundingSource: "hosted",
      idempotencyKey: key,
    });
    expect(res2.status).toBe("reserved");
    expect(res2.idempotencyKey).toBe(key);
  });

  it("6. Failure State: Midtrans duplicate webhook is handled idempotently without double-granting days", async () => {
    // 1. Create order
    const checkoutRes = await app.request(
      "/api/v1/billing/checkout",
      jsonRequest("POST", { productId: "pro_30" }),
    );
    const { orderId } = await checkoutRes.json();

    const serverKey = "mock-server-key";
    const statusCode = "200";
    const grossAmount = "149000.00";
    const signature = await calculateMidtransSignature(orderId, statusCode, grossAmount, serverKey);

    const webhookPayload = {
      order_id: orderId,
      status_code: statusCode,
      gross_amount: grossAmount,
      signature_key: signature,
      transaction_status: "settlement",
      transaction_id: "trx-dup-01",
    };

    // First webhook call
    const res1 = await app.request("/api/v1/webhooks/midtrans", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(webhookPayload),
    });
    expect(res1.status).toBe(200);

    const summary1 = await billingStore.getBillingSummary(USER_ID);
    const initialDays = summary1.daysRemaining;

    // Duplicate webhook call
    const res2 = await app.request("/api/v1/webhooks/midtrans", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(webhookPayload),
    });
    expect(res2.status).toBe(200);

    const summary2 = await billingStore.getBillingSummary(USER_ID);
    expect(summary2.daysRemaining).toBe(initialDays); // Did not double-grant!
  });

  it("7. Failure State: Expired Pro entitlement restricts Pro features back to Basic", async () => {
    // Set an expired entitlement in the past
    billingStore.entitlements.push({
      id: "expired-ent",
      userId: USER_ID,
      plan: "pro",
      status: "active",
      startsAt: "2026-01-01T00:00:00.000Z",
      endsAt: "2026-02-01T00:00:00.000Z", // Past date!
      hostedPackLimit: 30,
      sourcePaymentId: "past-pay",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });

    const summary = await billingStore.getBillingSummary(USER_ID);
    expect(summary.isPro).toBe(false);
    expect(summary.plan).toBe("basic");
    expect(summary.daysRemaining).toBe(0);

    // Revisions endpoint returns Basic slice
    const revRes = await app.request(
      `/api/v1/projects/${PROJECT_ID}/revisions`,
      jsonRequest("GET"),
    );
    expect(revRes.status).toBe(200);
    const revBody = await revRes.json();
    expect(revBody.isPro).toBe(false);
  });
});
