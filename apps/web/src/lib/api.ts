import {
  apiErrorSchema,
  createProjectInputSchema,
  projectListResponseSchema,
  projectSchema,
  updateProjectInputSchema,
  type AdapterId,
  type BasicBuildPack,
  type Blueprint,
  type BlueprintPatchOperation,
  type CreateProjectInput,
  type ProBuildPack,
  type Project,
  type ProjectListResponse,
  type RevisionDiff,
  type UpdateProjectInput,
} from "@rangkai/shared";

export class ProjectApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
    readonly requestId?: string,
  ) {
    super(message);
    this.name = "ProjectApiError";
  }
}

export interface ProjectPackResponse {
  pack: BasicBuildPack | ProBuildPack;
  revisionNumber: number;
  revisionId: string;
  createdAt?: string;
}

export interface RevisionItem {
  id: string;
  revisionNumber: number;
  source: string;
  changeSummary: Record<string, unknown>;
  parentRevisionId: string | null;
  createdAt: string;
}

export interface ImpactProposal {
  id: string;
  summary: string;
  affectedNodeIds: string[];
  patchOps: BlueprintPatchOperation[];
  explanation: string;
}

export interface ExportOptions {
  format?: "markdown" | "adapter" | "zip";
  adapter?: AdapterId;
}

export interface ExportResponse {
  filename: string;
  content?: string;
  contentType: string;
  files?: Array<{ path: string; content: string }>;
  base64?: string;
}

export interface ProjectApi {
  list(): Promise<ProjectListResponse>;
  create(input: CreateProjectInput): Promise<Project>;
  get(projectId: string): Promise<Project>;
  update(projectId: string, input: UpdateProjectInput): Promise<Project>;
  archive(projectId: string): Promise<Project>;
  restore(projectId: string): Promise<Project>;
  getPack(projectId: string): Promise<ProjectPackResponse>;
  exportPack(projectId: string, options?: ExportOptions): Promise<ExportResponse>;
  listRevisions(projectId: string): Promise<{ isPro: boolean; revisions: RevisionItem[] }>;
  getRevisionDiff(projectId: string, revisionId: string): Promise<{ diff: RevisionDiff }>;
  restoreRevision(projectId: string, revisionId: string): Promise<{ restored: boolean; revision: { id: string; revisionNumber: number; source: string } }>;
  requestImpactProposal(projectId: string, requestedChange: string): Promise<{ proposal: ImpactProposal }>;
  applyImpactProposal(projectId: string, proposalId: string, patchOps: BlueprintPatchOperation[]): Promise<{ applied: boolean; blueprint: Blueprint }>;
}

interface ProjectResponse {
  project: unknown;
}

export function createProjectApi(
  accessToken: string,
  request: typeof fetch = fetch,
): ProjectApi {
  async function call(path: string, init?: RequestInit): Promise<unknown> {
    const normalizedPath =
      path === "/" || path === ""
        ? ""
        : path.startsWith("/")
          ? path
          : `/${path}`;
    const response = await request(`/api/v1/projects${normalizedPath}`, {
      ...init,
      headers: {
        authorization: `Bearer ${accessToken}`,
        ...(init?.body ? { "content-type": "application/json" } : {}),
        ...init?.headers,
      },
    });
    const payload: unknown = await response.json().catch(() => null);

    if (!response.ok) {
      const parsed = apiErrorSchema.safeParse(payload);
      if (parsed.success) {
        throw new ProjectApiError(
          parsed.data.error.code,
          parsed.data.error.message,
          response.status,
          parsed.data.error.requestId,
        );
      }
      throw new ProjectApiError(
        "UNEXPECTED_RESPONSE",
        "Respons server tidak dapat dibaca. Coba lagi.",
        response.status,
      );
    }

    return payload;
  }

  function readProject(payload: unknown): Project {
    const result = projectSchema.safeParse(
      (payload as ProjectResponse | null)?.project,
    );
    if (!result.success) {
      throw new ProjectApiError(
        "UNEXPECTED_RESPONSE",
        "Data project dari server tidak valid.",
        500,
      );
    }
    return result.data;
  }

  return {
    async list() {
      const result = projectListResponseSchema.safeParse(await call("/"));
      if (!result.success) {
        throw new ProjectApiError(
          "UNEXPECTED_RESPONSE",
          "Daftar project dari server tidak valid.",
          500,
        );
      }
      return result.data;
    },
    async create(input) {
      const data = createProjectInputSchema.parse(input);
      return readProject(
        await call("/", { method: "POST", body: JSON.stringify(data) }),
      );
    },
    async get(projectId) {
      return readProject(await call(`/${projectId}`));
    },
    async update(projectId, input) {
      const data = updateProjectInputSchema.parse(input);
      return readProject(
        await call(`/${projectId}`, {
          method: "PATCH",
          body: JSON.stringify(data),
        }),
      );
    },
    async archive(projectId) {
      return readProject(await call(`/${projectId}`, { method: "DELETE" }));
    },
    async restore(projectId) {
      return readProject(
        await call(`/${projectId}/restore`, { method: "POST" }),
      );
    },
    async getPack(projectId) {
      const result = (await call(`/${projectId}/pack`)) as ProjectPackResponse;
      return result;
    },
    async exportPack(projectId, options = {}) {
      const result = (await call(`/${projectId}/exports`, {
        method: "POST",
        body: JSON.stringify(options),
      })) as ExportResponse;
      return result;
    },
    async listRevisions(projectId) {
      return (await call(`/${projectId}/revisions`)) as { isPro: boolean; revisions: RevisionItem[] };
    },
    async getRevisionDiff(projectId, revisionId) {
      return (await call(`/${projectId}/revisions/${revisionId}/diff`)) as { diff: RevisionDiff };
    },
    async restoreRevision(projectId, revisionId) {
      return (await call(`/${projectId}/revisions/${revisionId}/restore`, {
        method: "POST",
      })) as { restored: boolean; revision: { id: string; revisionNumber: number; source: string } };
    },
    async requestImpactProposal(projectId, requestedChange) {
      return (await call(`/${projectId}/impact-proposals`, {
        method: "POST",
        body: JSON.stringify({ requestedChange }),
      })) as { proposal: ImpactProposal };
    },
    async applyImpactProposal(projectId, proposalId, patchOps) {
      return (await call(`/${projectId}/impact-proposals/${proposalId}/apply`, {
        method: "POST",
        body: JSON.stringify({ patchOps }),
      })) as { applied: boolean; blueprint: Blueprint };
    },
  };
}
