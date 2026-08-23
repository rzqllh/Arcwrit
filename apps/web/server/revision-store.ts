import { BasicBuildPack, ProBuildPack } from "@rangkai/shared";
import { SupabaseClient } from "@supabase/supabase-js";

export interface ProjectRevisionRecord {
  id: string;
  projectId: string;
  revisionNumber: number;
  canonicalPack: BasicBuildPack | ProBuildPack;
  changeSummary: Record<string, unknown>;
  source: "generation" | "manual_edit" | "impact_patch" | "restore";
  parentRevisionId: string | null;
  createdBy: string;
  createdAt: string;
}

export interface CreateRevisionInput {
  projectId: string;
  canonicalPack: BasicBuildPack | ProBuildPack;
  changeSummary?: Record<string, unknown>;
  source?: "generation" | "manual_edit" | "impact_patch" | "restore";
  parentRevisionId?: string | null;
  createdBy: string;
}

export interface RevisionStore {
  createRevision(input: CreateRevisionInput): Promise<ProjectRevisionRecord>;
  getLatestRevision(projectId: string): Promise<ProjectRevisionRecord | null>;
  getRevision(revisionId: string): Promise<ProjectRevisionRecord | null>;
  listRevisions(projectId: string): Promise<ProjectRevisionRecord[]>;
}

export class MemoryRevisionStore implements RevisionStore {
  private revisions: Map<string, ProjectRevisionRecord> = new Map();

  async createRevision(
    input: CreateRevisionInput,
  ): Promise<ProjectRevisionRecord> {
    const existing = await this.listRevisions(input.projectId);
    const revisionNumber = existing.length + 1;
    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    const record: ProjectRevisionRecord = {
      id,
      projectId: input.projectId,
      revisionNumber,
      canonicalPack: input.canonicalPack,
      changeSummary: input.changeSummary || {},
      source: input.source || "generation",
      parentRevisionId: input.parentRevisionId || null,
      createdBy: input.createdBy,
      createdAt: now,
    };

    this.revisions.set(id, record);
    return record;
  }

  async getLatestRevision(
    projectId: string,
  ): Promise<ProjectRevisionRecord | null> {
    const projectRevisions = await this.listRevisions(projectId);
    if (projectRevisions.length === 0) return null;
    return projectRevisions[0]; // Sorted desc by revisionNumber
  }

  async getRevision(revisionId: string): Promise<ProjectRevisionRecord | null> {
    return this.revisions.get(revisionId) || null;
  }

  async listRevisions(projectId: string): Promise<ProjectRevisionRecord[]> {
    const all = Array.from(this.revisions.values()).filter(
      (r) => r.projectId === projectId,
    );
    return all.sort((a, b) => b.revisionNumber - a.revisionNumber);
  }
}

export class SupabaseRevisionStore implements RevisionStore {
  constructor(private readonly supabase: SupabaseClient) {}

  async createRevision(
    input: CreateRevisionInput,
  ): Promise<ProjectRevisionRecord> {
    const latest = await this.getLatestRevision(input.projectId);
    const revisionNumber = (latest?.revisionNumber || 0) + 1;

    const { data, error } = await this.supabase
      .from("project_revisions")
      .insert({
        project_id: input.projectId,
        revision_number: revisionNumber,
        canonical_pack: input.canonicalPack,
        change_summary: input.changeSummary || {},
        source: input.source || "generation",
        parent_revision_id: input.parentRevisionId || null,
        created_by: input.createdBy,
      })
      .select()
      .single();

    if (error || !data) {
      throw new Error(
        `Gagal menyimpan revisi project: ${error?.message || "Unknown error"}`,
      );
    }

    return this.mapRow(data);
  }

  async getLatestRevision(
    projectId: string,
  ): Promise<ProjectRevisionRecord | null> {
    const { data, error } = await this.supabase
      .from("project_revisions")
      .select()
      .eq("project_id", projectId)
      .order("revision_number", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;
    return this.mapRow(data);
  }

  async getRevision(revisionId: string): Promise<ProjectRevisionRecord | null> {
    const { data, error } = await this.supabase
      .from("project_revisions")
      .select()
      .eq("id", revisionId)
      .maybeSingle();

    if (error || !data) return null;
    return this.mapRow(data);
  }

  async listRevisions(projectId: string): Promise<ProjectRevisionRecord[]> {
    const { data, error } = await this.supabase
      .from("project_revisions")
      .select()
      .eq("project_id", projectId)
      .order("revision_number", { ascending: false });

    if (error || !data) return [];
    return data.map((r: any) => this.mapRow(r));
  }

  private mapRow(row: any): ProjectRevisionRecord {
    return {
      id: row.id,
      projectId: row.project_id,
      revisionNumber: row.revision_number,
      canonicalPack: row.canonical_pack,
      changeSummary: row.change_summary,
      source: row.source,
      parentRevisionId: row.parent_revision_id,
      createdBy: row.created_by,
      createdAt: row.created_at,
    };
  }
}
