import { createClient } from "@supabase/supabase-js";

import { SupabaseBillingStore } from "./billing-store";
import { SupabaseCredentialStore } from "./credential-store";
import { SupabasePlanningSessionStore } from "./planning-store";
import { SupabaseProjectStore } from "./project-store";
import { SupabaseRevisionStore } from "./revision-store";
import { SupabaseUsageStore } from "./usage-store";

export interface ApiEnvironment {
  SUPABASE_ANON_KEY: string;
  SUPABASE_URL: string;
  GEMINI_API_KEY?: string;
  MASTER_ENCRYPTION_KEY?: string;
  BYOK_ENCRYPTION_SECRET?: string;
  MIDTRANS_SERVER_KEY?: string;
  MIDTRANS_CLIENT_KEY?: string;
  MIDTRANS_IS_PRODUCTION?: string;
}

export async function authenticateRequest(
  token: string,
  environment: ApiEnvironment,
) {
  const client = createClient(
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
  const { data, error } = await client.auth.getUser(token);

  if (error || !data.user) {
    throw new Error("Invalid access token");
  }

  return {
    userId: data.user.id,
    store: new SupabaseProjectStore(client),
    planningStore: new SupabasePlanningSessionStore(client),
    revisionStore: new SupabaseRevisionStore(client),
    usageStore: new SupabaseUsageStore(client),
    credentialStore: new SupabaseCredentialStore(client),
    billingStore: new SupabaseBillingStore(client),
  };
}
