import { createClient } from "@supabase/supabase-js";

import { SupabasePlanningSessionStore } from "./planning-store";
import { SupabaseProjectStore } from "./project-store";
import { SupabaseRevisionStore } from "./revision-store";

export interface ApiEnvironment {
  SUPABASE_ANON_KEY: string;
  SUPABASE_URL: string;
  GEMINI_API_KEY?: string;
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
  };
}
