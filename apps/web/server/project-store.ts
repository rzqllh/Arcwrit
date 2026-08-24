import type { SupabaseClient } from "@supabase/supabase-js";
import {
  projectSchema,
  type CreateProjectInput,
  type Project,
  type UpdateProjectInput,
} from "@rangkai/shared";

const PROJECT_COLUMNS = [
  "id",
  "owner_id",
  "name",
  "slug",
  "subtype",
  "status",
  "planning_depth",
  "engineering_style",
  "output_language",
  "current_revision_id",
  "created_at",
  "updated_at",
  "archived_at",
].join(",");

interface ProjectRow {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  subtype: string;
  status: string;
  planning_depth: string;
  engineering_style: string;
  output_language: string;
  current_revision_id: string | null;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
}

export interface CreateProjectRecord extends CreateProjectInput {
  id: string;
  ownerId: string;
  slug: string;
  status?: Project["status"];
  currentRevisionId?: string | null;
  createdAt?: string;
  updatedAt?: string;
  archivedAt?: string | null;
}

export interface UpdateProjectRecord extends UpdateProjectInput {
  status?: Project["status"];
  currentRevisionId?: string | null;
  slug?: string;
  updatedAt?: string;
}

export interface ProjectStore {
  list(ownerId: string): Promise<Project[]>;
  countActive(ownerId: string): Promise<number>;
  get(ownerId: string, projectId: string): Promise<Project | null>;
  create(record: CreateProjectRecord): Promise<Project>;
  update(
    ownerId: string,
    projectId: string,
    input: UpdateProjectRecord,
  ): Promise<Project | null>;
  archive(
    ownerId: string,
    projectId: string,
    archivedAt: string,
  ): Promise<Project | null>;
  restore(ownerId: string, projectId: string): Promise<Project | null>;
}

export class ProjectStoreError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ProjectStoreError";
  }
}

export function mapProjectRow(row: ProjectRow): Project {
  return projectSchema.parse({
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    slug: row.slug,
    subtype: row.subtype,
    status: row.status,
    planningDepth: row.planning_depth,
    engineeringStyle: row.engineering_style,
    outputLanguage: row.output_language,
    currentRevisionId: row.current_revision_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    archivedAt: row.archived_at,
  });
}

function throwStoreError(error: { code?: string; message: string }): never {
  throw new ProjectStoreError(error.code ?? "PROJECT_STORE_ERROR", error.message);
}

export class SupabaseProjectStore implements ProjectStore {
  constructor(
    private readonly client: SupabaseClient,
    private readonly serverClient: SupabaseClient = client,
  ) {}

  async list(ownerId: string): Promise<Project[]> {
    const { data, error } = await this.client
      .from("projects")
      .select(PROJECT_COLUMNS)
      .eq("owner_id", ownerId)
      .order("updated_at", { ascending: false });
    if (error) throwStoreError(error);
    return (data as unknown as ProjectRow[]).map(mapProjectRow);
  }

  async countActive(ownerId: string): Promise<number> {
    const { count, error } = await this.client
      .from("projects")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", ownerId)
      .neq("status", "archived");
    if (error) throwStoreError(error);
    return count ?? 0;
  }

  async get(ownerId: string, projectId: string): Promise<Project | null> {
    const { data, error } = await this.client
      .from("projects")
      .select(PROJECT_COLUMNS)
      .eq("owner_id", ownerId)
      .eq("id", projectId)
      .maybeSingle();
    if (error) throwStoreError(error);
    return data ? mapProjectRow(data as unknown as ProjectRow) : null;
  }

  async create(record: CreateProjectRecord): Promise<Project> {
    const { data, error } = await this.client
      .from("projects")
      .insert({
        id: record.id,
        owner_id: record.ownerId,
        name: record.name,
        slug: record.slug,
        subtype: record.subtype,
        status: "draft",
        planning_depth: record.planningDepth,
        engineering_style: record.engineeringStyle,
        output_language: record.outputLanguage,
      })
      .select(PROJECT_COLUMNS)
      .single();
    if (error) throwStoreError(error);
    return mapProjectRow(data as unknown as ProjectRow);
  }

  async update(
    ownerId: string,
    projectId: string,
    input: UpdateProjectRecord,
  ): Promise<Project | null> {
    const row = {
      ...(input.name === undefined ? {} : { name: input.name }),
      ...(input.subtype === undefined ? {} : { subtype: input.subtype }),
      ...(input.planningDepth === undefined
        ? {}
        : { planning_depth: input.planningDepth }),
      ...(input.engineeringStyle === undefined
        ? {}
        : { engineering_style: input.engineeringStyle }),
      ...(input.outputLanguage === undefined
        ? {}
        : { output_language: input.outputLanguage }),
      ...(input.slug === undefined ? {} : { slug: input.slug }),
      ...(input.status === undefined ? {} : { status: input.status }),
      ...(input.currentRevisionId === undefined
        ? {}
        : { current_revision_id: input.currentRevisionId }),
    };

    const needsPrivilegedWrite =
      input.status !== undefined || input.currentRevisionId !== undefined;
    const writeClient = needsPrivilegedWrite ? this.serverClient : this.client;

    const { data, error } = await writeClient
      .from("projects")
      .update(row)
      .eq("owner_id", ownerId)
      .eq("id", projectId)
      .select(PROJECT_COLUMNS)
      .maybeSingle();
    if (error) throwStoreError(error);
    return data ? mapProjectRow(data as unknown as ProjectRow) : null;
  }

  async archive(
    ownerId: string,
    projectId: string,
    archivedAt: string,
  ): Promise<Project | null> {
    const { data, error } = await this.client
      .from("projects")
      .update({ status: "archived", archived_at: archivedAt })
      .eq("owner_id", ownerId)
      .eq("id", projectId)
      .neq("status", "archived")
      .select(PROJECT_COLUMNS)
      .maybeSingle();
    if (error) throwStoreError(error);
    return data ? mapProjectRow(data as unknown as ProjectRow) : null;
  }

  async restore(ownerId: string, projectId: string): Promise<Project | null> {
    const { data, error } = await this.client
      .from("projects")
      .update({ status: "draft", archived_at: null })
      .eq("owner_id", ownerId)
      .eq("id", projectId)
      .eq("status", "archived")
      .select(PROJECT_COLUMNS)
      .maybeSingle();
    if (error) throwStoreError(error);
    return data ? mapProjectRow(data as unknown as ProjectRow) : null;
  }
}
