import type { Project } from "@rangkai/shared";
import { ArrowLeft, Check, RefreshCcw } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

import type { ProjectApi } from "../lib/api";

interface ProjectPageProps {
  api: ProjectApi;
  projectId: string;
}

export function ProjectPage({ api, projectId }: ProjectPageProps) {
  const [project, setProject] = useState<Project | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const next = await api.get(projectId);
      setProject(next);
      setName(next.name);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Project gagal dimuat.");
    }
  }, [api, projectId]);

  useEffect(() => { void load(); }, [load]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!name.trim() || !project) return;
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const next = await api.update(project.id, { name });
      setProject(next);
      setName(next.name);
      setSaved(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Perubahan gagal disimpan.");
    } finally {
      setSaving(false);
    }
  }

  if (!project && !error) return <div className="workspace-state"><span className="loading-mark" />Membuka project...</div>;
  if (!project) return (
    <div className="workspace-state error-state" role="alert">
      <strong>Project belum bisa dibuka.</strong><p>{error}</p>
      <button className="secondary-button" type="button" onClick={() => void load()}><RefreshCcw aria-hidden="true" /> Coba lagi</button>
    </div>
  );

  return (
    <div className="project-page">
      <a className="back-link" href="/app"><ArrowLeft aria-hidden="true" /> Kembali ke projects</a>
      <header className="workspace-heading narrow-heading">
        <div><h1>{project.name}</h1><p>Fondasi project siap. Planning adaptif dimulai pada fase berikutnya.</p></div>
        <span className={`status-chip status-${project.status}`}>{project.status}</span>
      </header>

      <section className="project-foundation" aria-labelledby="foundation-title">
        <div className="foundation-copy">
          <h2 id="foundation-title">Project foundation</h2>
          <p>Metadata ini menjadi konteks awal untuk sesi planning dan blueprint.</p>
          <dl>
            <div><dt>Tipe</dt><dd>{project.subtype.replaceAll("_", " ")}</dd></div>
            <div><dt>Kedalaman</dt><dd>{project.planningDepth}</dd></div>
            <div><dt>Engineering</dt><dd>{project.engineeringStyle}</dd></div>
            <div><dt>Bahasa</dt><dd>{project.outputLanguage.toUpperCase()}</dd></div>
          </dl>
        </div>
        <form className="rename-form" onSubmit={(event) => void save(event)}>
          <label htmlFor="rename-project">Nama project</label>
          <input id="rename-project" value={name} onChange={(event) => { setName(event.target.value); setSaved(false); }} />
          <button className="primary-button" type="submit" disabled={saving || !name.trim() || name.trim() === project.name}>
            {saving ? "Menyimpan..." : "Simpan nama"}
          </button>
          {saved ? <p className="form-success" role="status"><Check aria-hidden="true" /> Nama tersimpan.</p> : null}
          {error ? <p className="inline-error" role="alert">{error}</p> : null}
        </form>
      </section>
    </div>
  );
}
