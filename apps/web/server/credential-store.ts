import type { SupabaseClient } from "@supabase/supabase-js";

export interface StoredCredential {
  id: string;
  userId: string;
  provider: "gemini";
  ciphertext: string;
  iv: string;
  authTag?: string | null;
  keyVersion: number;
  lastFour: string;
  validationStatus: "valid" | "invalid" | "revoked";
  validatedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface CredentialMetadata {
  id: string;
  provider: "gemini";
  lastFour: string;
  validationStatus: "valid" | "invalid" | "revoked";
  validatedAt: string;
  createdAt: string;
}

export class CredentialStoreError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "CredentialStoreError";
  }
}

export interface CredentialStore {
  getCredential(
    userId: string,
    provider: "gemini",
  ): Promise<StoredCredential | null>;
  getCredentialMetadata(userId: string): Promise<CredentialMetadata[]>;
  saveCredential(input: {
    userId: string;
    provider: "gemini";
    ciphertext: string;
    iv: string;
    keyVersion: number;
    lastFour: string;
  }): Promise<CredentialMetadata>;
  deleteCredential(userId: string, provider: "gemini"): Promise<boolean>;
}

export class MemoryCredentialStore implements CredentialStore {
  private credentials: Map<string, StoredCredential> = new Map();

  private makeKey(userId: string, provider: string): string {
    return `${userId}:${provider}`;
  }

  async getCredential(
    userId: string,
    provider: "gemini",
  ): Promise<StoredCredential | null> {
    return this.credentials.get(this.makeKey(userId, provider)) || null;
  }

  async getCredentialMetadata(userId: string): Promise<CredentialMetadata[]> {
    return Array.from(this.credentials.values())
      .filter((c) => c.userId === userId)
      .map((c) => ({
        id: c.id,
        provider: c.provider,
        lastFour: c.lastFour,
        validationStatus: c.validationStatus,
        validatedAt: c.validatedAt,
        createdAt: c.createdAt,
      }));
  }

  async saveCredential(input: {
    userId: string;
    provider: "gemini";
    ciphertext: string;
    iv: string;
    keyVersion: number;
    lastFour: string;
  }): Promise<CredentialMetadata> {
    const key = this.makeKey(input.userId, input.provider);
    const existing = this.credentials.get(key);
    const now = new Date().toISOString();

    const record: StoredCredential = {
      id: existing ? existing.id : crypto.randomUUID(),
      userId: input.userId,
      provider: input.provider,
      ciphertext: input.ciphertext,
      iv: input.iv,
      keyVersion: input.keyVersion,
      lastFour: input.lastFour,
      validationStatus: "valid",
      validatedAt: now,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };

    this.credentials.set(key, record);
    return {
      id: record.id,
      provider: record.provider,
      lastFour: record.lastFour,
      validationStatus: record.validationStatus,
      validatedAt: record.validatedAt,
      createdAt: record.createdAt,
    };
  }

  async deleteCredential(
    userId: string,
    provider: "gemini",
  ): Promise<boolean> {
    const key = this.makeKey(userId, provider);
    return this.credentials.delete(key);
  }
}

export class SupabaseCredentialStore implements CredentialStore {
  constructor(private readonly supabase: SupabaseClient) {}

  async getCredential(
    userId: string,
    provider: "gemini",
  ): Promise<StoredCredential | null> {
    const { data, error } = await this.supabase
      .from("ai_credentials")
      .select("*")
      .eq("user_id", userId)
      .eq("provider", provider)
      .maybeSingle();

    if (error) {
      throw new CredentialStoreError(
        "QUERY_FAILED",
        `Gagal membaca kredensial AI: ${error.message}`,
      );
    }

    if (!data) return null;

    return {
      id: String(data.id),
      userId: String(data.user_id),
      provider: data.provider as "gemini",
      ciphertext: String(data.ciphertext),
      iv: String(data.iv),
      authTag: data.auth_tag ? String(data.auth_tag) : null,
      keyVersion: Number(data.key_version) || 1,
      lastFour: String(data.last_four),
      validationStatus: data.validation_status as "valid" | "invalid" | "revoked",
      validatedAt: String(data.validated_at),
      createdAt: String(data.created_at),
      updatedAt: String(data.updated_at),
    };
  }

  async getCredentialMetadata(userId: string): Promise<CredentialMetadata[]> {
    const { data, error } = await this.supabase
      .from("ai_credentials")
      .select("id, provider, last_four, validation_status, validated_at, created_at")
      .eq("user_id", userId);

    if (error) {
      throw new CredentialStoreError(
        "QUERY_FAILED",
        `Gagal membaca metadata kredensial AI: ${error.message}`,
      );
    }

    return (data || []).map((row) => ({
      id: String(row.id),
      provider: row.provider as "gemini",
      lastFour: String(row.last_four),
      validationStatus: row.validation_status as "valid" | "invalid" | "revoked",
      validatedAt: String(row.validated_at),
      createdAt: String(row.created_at),
    }));
  }

  async saveCredential(input: {
    userId: string;
    provider: "gemini";
    ciphertext: string;
    iv: string;
    keyVersion: number;
    lastFour: string;
  }): Promise<CredentialMetadata> {
    const now = new Date().toISOString();
    const { data, error } = await this.supabase
      .from("ai_credentials")
      .upsert(
        {
          user_id: input.userId,
          provider: input.provider,
          ciphertext: input.ciphertext,
          iv: input.iv,
          key_version: input.keyVersion,
          last_four: input.lastFour,
          validation_status: "valid",
          validated_at: now,
          updated_at: now,
        },
        { onConflict: "user_id,provider" },
      )
      .select("id, provider, last_four, validation_status, validated_at, created_at")
      .single();

    if (error) {
      throw new CredentialStoreError(
        "SAVE_FAILED",
        `Gagal menyimpan kredensial AI: ${error.message}`,
      );
    }

    return {
      id: String(data.id),
      provider: data.provider as "gemini",
      lastFour: String(data.last_four),
      validationStatus: data.validation_status as "valid" | "invalid" | "revoked",
      validatedAt: String(data.validated_at),
      createdAt: String(data.created_at),
    };
  }

  async deleteCredential(
    userId: string,
    provider: "gemini",
  ): Promise<boolean> {
    const { error } = await this.supabase
      .from("ai_credentials")
      .delete()
      .eq("user_id", userId)
      .eq("provider", provider);

    if (error) {
      throw new CredentialStoreError(
        "DELETE_FAILED",
        `Gagal menghapus kredensial AI: ${error.message}`,
      );
    }

    return true;
  }
}
