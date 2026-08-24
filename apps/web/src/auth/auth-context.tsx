import type { Session, User } from "@supabase/supabase-js";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";

import { getSupabaseClient } from "../lib/supabase";

interface AuthState {
  error: string | null;
  loading: boolean;
  session: Session | null;
  signOut(): Promise<void>;
  user: User | null;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    try {
      const supabase = getSupabaseClient();
      void supabase.auth.getSession().then(({ data, error: sessionError }) => {
        if (!active) return;
        if (sessionError) setError("Sesi tidak dapat diperiksa. Muat ulang halaman.");
        setSession(data.session);
        setLoading(false);
      });

      const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
        if (!active) return;
        if (event === "SIGNED_OUT") {
          setSession(null);
          setLoading(false);
          return;
        }
        setSession((prev) => {
          if (!prev && !nextSession) return null;
          if (
            prev?.access_token === nextSession?.access_token &&
            prev?.user?.id === nextSession?.user?.id
          ) {
            return prev;
          }
          return nextSession;
        });
        setLoading(false);
      });

      return () => {
        active = false;
        data.subscription.unsubscribe();
      };
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Konfigurasi auth gagal.");
      setLoading(false);
    }
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      error,
      loading,
      session,
      user: session?.user ?? null,
      signOut: async () => {
        await getSupabaseClient().auth.signOut();
      },
    }),
    [error, loading, session],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth harus digunakan di dalam AuthProvider");
  return value;
}
