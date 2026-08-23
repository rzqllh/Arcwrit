import type { ProjectApi } from "../lib/api";
import type { PlanningSessionApi } from "../lib/planning-api";
import { BuilderPage } from "./builder-page";

export interface ProjectPageProps {
  api: ProjectApi;
  planningApi?: PlanningSessionApi | null;
  projectId: string;
}

export function ProjectPage({ api, planningApi, projectId }: ProjectPageProps) {
  return (
    <BuilderPage
      api={api}
      planningApi={planningApi}
      projectId={projectId}
    />
  );
}

export { BuilderPage };
