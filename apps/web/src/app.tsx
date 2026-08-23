import type { Session, User } from "@supabase/supabase-js";
import { useEffect, useMemo, useState } from "react";

import { AppShell } from "./components/app-shell";
import { useAuth } from "./auth/auth-context";
import { createProjectApi, type ProjectApi } from "./lib/api";
import {
  createPlanningSessionApi,
  type PlanningSessionApi,
} from "./lib/planning-api";
import { navigate } from "./lib/navigation";
import { AuthCallbackPage } from "./pages/auth-callback-page";
import { DashboardPage } from "./pages/dashboard-page";
import { LandingPage } from "./pages/landing-page";
import { LoginPage } from "./pages/login-page";
import { NewProjectPage } from "./pages/new-project-page";
import { NotFoundPage } from "./pages/not-found-page";
import { ProjectPage } from "./pages/project-page";

export interface RouterAuthState {
  error: string | null;
  loading: boolean;
  session: Session | null;
  signOut(): Promise<void>;
  user: User | null;
}

interface AppRouterProps {
  api?: ProjectApi;
  planningApi?: PlanningSessionApi;
  auth: RouterAuthState;
}

function usePathname() {
  const [location, setLocation] = useState(() => `${window.location.pathname}${window.location.search}`);
  useEffect(() => {
    const update = () => setLocation(`${window.location.pathname}${window.location.search}`);
    window.addEventListener("popstate", update);
    return () => window.removeEventListener("popstate", update);
  }, []);
  return location;
}

function AuthGuard({ auth, children }: { auth: RouterAuthState; children: React.ReactNode }) {
  useEffect(() => {
    if (!auth.loading && !auth.session) {
      const returnTo = `${window.location.pathname}${window.location.search}`;
      navigate(`/login?returnTo=${encodeURIComponent(returnTo)}`, true);
    }
  }, [auth.loading, auth.session]);

  if (auth.loading) return <main id="main-content" className="workspace-state">Memeriksa sesi...</main>;
  if (auth.error) return <main id="main-content" className="workspace-state error-state" role="alert"><strong>Sesi belum bisa diperiksa.</strong><p>{auth.error}</p></main>;
  if (!auth.session) return <main id="main-content" className="workspace-state">Mengarahkan ke halaman masuk...</main>;
  return children;
}

export function AppRouter({ auth, api, planningApi }: AppRouterProps) {
  const location = usePathname();
  const pathname = location.split("?")[0];
  const projectApi = useMemo(
    () => api ?? (auth.session ? createProjectApi(auth.session.access_token) : null),
    [api, auth.session],
  );
  const sessionPlanningApi = useMemo(
    () =>
      planningApi ??
      (auth.session ? createPlanningSessionApi(auth.session.access_token) : null),
    [planningApi, auth.session],
  );

  if (pathname === "/") return <LandingPage />;
  if (pathname === "/login") return <LoginPage />;
  if (pathname === "/auth/callback") return <AuthCallbackPage />;

  if (pathname.startsWith("/app")) {
    let page: React.ReactNode = <NotFoundPage app />;
    if (projectApi) {
      if (pathname === "/app" || pathname === "/app/") {
        page = <DashboardPage api={projectApi} />;
      } else if (pathname === "/app/new") {
        page = <NewProjectPage api={projectApi} />;
      } else {
        const match = pathname.match(/^\/app\/project\/([^/]+)\/builder$/);
        if (match)
          page = (
            <ProjectPage
              api={projectApi}
              planningApi={sessionPlanningApi}
              projectId={match[1]}
            />
          );
      }
    }

    return (
      <AuthGuard auth={auth}>
        <AppShell email={auth.user?.email} onSignOut={auth.signOut}>{page}</AppShell>
      </AuthGuard>
    );
  }

  return <NotFoundPage />;
}

export function App() {
  const auth = useAuth();
  return <AppRouter auth={auth} />;
}
