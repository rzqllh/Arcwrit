import type { Project, ProjectListResponse } from "@rangkai/shared";
import {
  Archive,
  ArrowRight,
  FolderOpen,
  Plus,
  RefreshCcw,
  RotateCcw,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import type { ProjectApi } from "../lib/api";

const statusLabels: Record<Project["status"], string> = {
  archived: "Diarsipkan",
  draft: "Draft",
  planning: "Planning",
  ready: "Siap",
};

interface DashboardPageProps {
  api: ProjectApi;
}

export function DashboardPage({ api }: DashboardPageProps) {
  const [data, setData] = useState<ProjectListResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mutatingId, setMutatingId] = useState<string | null>(null);

  const apiRef = useRef(api);
  apiRef.current = api;

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await apiRef.current.list());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Project gagal dimuat.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function archive(project: Project) {
    setMutatingId(project.id);
    setError(null);
    try {
      const archived = await api.archive(project.id);
      setData((current) =>
        current
          ? {
              ...current,
              activeCount: current.activeCount - 1,
              projects: current.projects.map((item) =>
                item.id === project.id ? archived : item,
              ),
            }
          : current,
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Project gagal diarsipkan.");
    } finally {
      setMutatingId(null);
    }
  }

  async function restore(project: Project) {
    setMutatingId(project.id);
    setError(null);
    try {
      const restored = await api.restore(project.id);
      setData((current) =>
        current
          ? {
              ...current,
              activeCount: current.activeCount + 1,
              projects: current.projects.map((item) =>
                item.id === project.id ? restored : item,
              ),
            }
          : current,
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Project gagal dipulihkan.");
    } finally {
      setMutatingId(null);
    }
  }

  if (!data && !error) {
    return <div className="workspace-state"><span className="loading-mark" />Memuat project...</div>;
  }

  if (!data && error) {
    return (
      <div className="workspace-state error-state" role="alert">
        <strong>Daftar project belum bisa dibuka.</strong>
        <p>{error}</p>
        <button className="secondary-button" type="button" onClick={() => void load()}>
          <RefreshCcw aria-hidden="true" /> Coba lagi
        </button>
      </div>
    );
  }

  if (!data) return null;
  const atLimit = data.activeCount >= data.activeLimit;
  const activeProjects = data.projects.filter((project) => project.status !== "archived");
  const archivedProjects = data.projects.filter((project) => project.status === "archived");

  return (
    <div className="dashboard-page">
      <header className="workspace-heading">
        <div>
          <h1>Project Register</h1>
          <p>Semua rencana aktif dan draft yang kamu simpan.</p>
        </div>
        <div className="workspace-actions">
          <span className={`capacity-readout${atLimit ? " is-full" : ""}`}>
            {data.activeCount} dari {data.activeLimit} aktif
          </span>
          <a className={`primary-button${atLimit ? " is-disabled" : ""}`} href={atLimit ? undefined : "/app/new"} aria-disabled={atLimit}>
            <Plus aria-hidden="true" /> Project baru
          </a>
        </div>
      </header>

      {atLimit ? (
        <p className="limit-notice" role="status">
          <Archive aria-hidden="true" /> Arsipkan satu project untuk membuat yang baru.
        </p>
      ) : null}
      {error ? <p className="inline-error" role="alert">{error}</p> : null}

      {data.projects.length === 0 ? (
        <section className="empty-register">
          <FolderOpen aria-hidden="true" />
          <h2>Belum ada project.</h2>
          <p>Mulai dari satu ide. Metadata project dapat dirapikan sebelum planning.</p>
          <a className="primary-button" href="/app/new">Buat project pertama <ArrowRight aria-hidden="true" /></a>
        </section>
      ) : (
        <>
          <section className="project-register" aria-labelledby="active-projects-title">
            <div className="register-heading">
              <h2 id="active-projects-title">Project aktif</h2>
              <span>{activeProjects.length}</span>
            </div>
            {activeProjects.length ? (
              <ul className="project-list">
                {activeProjects.map((project) => (
                  <li key={project.id} className="project-row">
                    <a href={`/app/project/${project.id}/builder`} className="project-main-link">
                      <span className="project-name">{project.name}</span>
                      <span className="project-meta">{statusLabels[project.status]} · {project.subtype.replaceAll("_", " ")}</span>
                    </a>
                    <span className={`status-chip status-${project.status}`}>{statusLabels[project.status]}</span>
                    <button className="icon-button" type="button" onClick={() => void archive(project)} disabled={mutatingId === project.id} aria-label={`Arsipkan ${project.name}`} title="Arsipkan project">
                      <Archive aria-hidden="true" />
                    </button>
                    <a className="icon-button" href={`/app/project/${project.id}/builder`} aria-label={`Buka ${project.name}`} title="Buka project">
                      <ArrowRight aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            ) : <p className="register-empty">Tidak ada project aktif.</p>}
          </section>

          {archivedProjects.length ? (
            <section className="project-register archived-register" aria-labelledby="archived-projects-title">
              <div className="register-heading">
                <h2 id="archived-projects-title">Arsip</h2>
                <span>{archivedProjects.length}</span>
              </div>
              <ul className="project-list">
                {archivedProjects.map((project) => (
                  <li key={project.id} className="project-row">
                    <div className="project-main-link">
                      <span className="project-name">{project.name}</span>
                      <span className="project-meta">Diarsipkan</span>
                    </div>
                    <button className="secondary-button compact-button" type="button" onClick={() => void restore(project)} disabled={mutatingId === project.id || atLimit}>
                      <RotateCcw aria-hidden="true" /> Pulihkan
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
