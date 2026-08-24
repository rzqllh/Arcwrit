import { createClient } from "@supabase/supabase-js";
import { isAdminEmail } from "@rangkai/shared";

import { SupabaseBillingStore } from "./billing-store";
import { SupabaseCredentialStore } from "./credential-store";
import { SupabasePlanningSessionStore } from "./planning-store";
import { SupabaseProjectStore } from "./project-store";
import { SupabaseRevisionStore } from "./revision-store";
import { SupabaseUsageStore } from "./usage-store";

export interface ApiEnvironment {
  SUPABASE_ANON_KEY: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  SUPABASE_URL: string;
  GEMINI_API_KEY?: string;
  MASTER_ENCRYPTION_KEY?: string;
  BYOK_ENCRYPTION_SECRET?: string;
  MIDTRANS_SERVER_KEY?: string;
  MIDTRANS_CLIENT_KEY?: string;
  MIDTRANS_IS_PRODUCTION?: string;
}

export interface AuthenticatedRequest {
  userId: string;
  userEmail?: string | null;
  isAdmin?: boolean;
  store: SupabaseProjectStore;
  planningStore: SupabasePlanningSessionStore;
  revisionStore: SupabaseRevisionStore;
  usageStore: SupabaseUsageStore;
  credentialStore: SupabaseCredentialStore;
  billingStore: SupabaseBillingStore;
}

function createServerClient(environment: ApiEnvironment) {
  const serviceRoleKey = environment.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!serviceRoleKey) {
    throw new Error(
      "Server belum dikonfigurasi: SUPABASE_SERVICE_ROLE_KEY wajib tersedia untuk operasi server-side.",
    );
  }

  return createClient(environment.SUPABASE_URL, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
}

export async function authenticateRequest(
  token: string,
  environment: ApiEnvironment,
) {
  // Keep the authenticated user client for owner-scoped project/planning reads
  // and writes so RLS remains an active defense-in-depth boundary.
  const userClient = createClient(
    environment.SUPABASE_URL,
    environment.SUPABASE_ANON_KEY,
    {
      auth: {
        autoRefreshToken: false,
        detectSessionInUrl: false,
        persistSession: false,
      },
      global: {
        headers: { Authorization: `Bearer ${token}` },
      },
    },
  );

  const { data, error } = await userClient.auth.getUser(token);

  if (error || !data.user) {
    throw new Error("Invalid access token");
  }

  // Usage ledger, encrypted credentials, billing records, and revisions contain
  // server-owned mutations. Their RLS policies intentionally reserve writes for
  // service_role, so they must never be instantiated with the user's anon client.
  const serverClient = createServerClient(environment);

  return {
    userId: data.user.id,
    userEmail: data.user.email ?? null,
    isAdmin: isAdminEmail(data.user.email),
    store: new SupabaseProjectStore(userClient, serverClient),
    planningStore: new SupabasePlanningSessionStore(userClient),
    revisionStore: new SupabaseRevisionStore(serverClient),
    usageStore: new SupabaseUsageStore(serverClient),
    credentialStore: new SupabaseCredentialStore(serverClient),
    billingStore: new SupabaseBillingStore(serverClient),
  };
}
