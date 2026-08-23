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
import { BillingPage } from "./pages/billing-page";
import { DashboardPage } from "./pages/dashboard-page";
import { ExportPage } from "./pages/export-page";
import { LandingPage } from "./pages/landing-page";
import { LoginPage } from "./pages/login-page";
import { NewProjectPage } from "./pages/new-project-page";
import { NotFoundPage } from "./pages/not-found-page";
import { PackPage } from "./pages/pack-page";
import { ProjectPage } from "./pages/project-page";
import { SettingsAiPage } from "./pages/settings-ai-page";
import { createSettingsApi, type SettingsApi } from "./lib/settings-api";
import { createBillingApi, type BillingApi } from "./lib/billing-api";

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
  settingsApi?: SettingsApi;
  billingApi?: BillingApi;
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

export function AppRouter({ auth, api, planningApi, settingsApi, billingApi }: AppRouterProps) {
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
  const appSettingsApi = useMemo(
    () =>
      settingsApi ??
      (auth.session ? createSettingsApi(auth.session.access_token) : null),
    [settingsApi, auth.session],
  );
  const appBillingApi = useMemo(
    () =>
      billingApi ??
      (auth.session ? createBillingApi(auth.session.access_token) : null),
    [billingApi, auth.session],
  );

  if (pathname === "/") return <LandingPage />;
  if (pathname === "/login") return <LoginPage />;
  if (pathname === "/auth/callback") return <AuthCallbackPage />;

  if (pathname.startsWith("/app")) {
    let page: React.ReactNode = <NotFoundPage app />;
    if (pathname === "/app/billing") {
      if (appBillingApi) {
        page = <BillingPage api={appBillingApi} />;
      }
    } else if (pathname === "/app/settings" || pathname === "/app/settings/ai") {
      if (appSettingsApi) {
        page = <SettingsAiPage api={appSettingsApi} />;
      }
    } else if (projectApi) {
      if (pathname === "/app" || pathname === "/app/") {
        page = <DashboardPage api={projectApi} />;
      } else if (pathname === "/app/new") {
        page = <NewProjectPage api={projectApi} />;
      } else {
        const builderMatch = pathname.match(/^\/app\/project\/([^/]+)\/builder$/);
        const packMatch = pathname.match(/^\/app\/project\/([^/]+)\/pack$/);
        const exportMatch = pathname.match(/^\/app\/project\/([^/]+)\/export$/);

        if (builderMatch) {
          page = (
            <ProjectPage
              api={projectApi}
              planningApi={sessionPlanningApi}
              projectId={builderMatch[1]}
            />
          );
        } else if (packMatch) {
          page = (
            <PackPage
              api={projectApi}
              planningApi={sessionPlanningApi}
              projectId={packMatch[1]}
            />
          );
        } else if (exportMatch) {
          page = (
            <ExportPage
              api={projectApi}
              projectId={exportMatch[1]}
            />
          );
        }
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
