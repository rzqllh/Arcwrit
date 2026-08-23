import type {
  EngineeringStyle,
  OutputLanguage,
  PlanningDepth,
  ProjectSubtype,
} from "@rangkai/shared";
import { ArrowLeft, ArrowRight, Lightbulb } from "lucide-react";
import { useState, type FormEvent } from "react";

import type { ProjectApi } from "../lib/api";
import { navigate } from "../lib/navigation";
import { clearPendingIdea, readPendingIdea, savePendingIdea } from "../lib/pending-idea";

interface NewProjectPageProps {
  api: ProjectApi;
}

export function NewProjectPage({ api }: NewProjectPageProps) {
  const [idea, setIdea] = useState(() => readPendingIdea() ?? "");
  const [name, setName] = useState("");
  const [subtype, setSubtype] = useState<ProjectSubtype>("custom");
  const [planningDepth, setPlanningDepth] = useState<PlanningDepth>("standard");
  const [engineeringStyle, setEngineeringStyle] = useState<EngineeringStyle>("balanced");
  const [outputLanguage, setOutputLanguage] = useState<OutputLanguage>("id");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!idea.trim() || !name.trim()) {
      setError("Lengkapi ide awal dan nama project.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const project = await api.create({
        name,
        subtype,
        planningDepth,
        engineeringStyle,
        outputLanguage,
      });
      clearPendingIdea();
      navigate(`/app/project/${project.id}/builder`, true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Project gagal dibuat.");
      setBusy(false);
    }
  }

  return (
    <div className="new-project-page">
      <a className="back-link" href="/app"><ArrowLeft aria-hidden="true" /> Kembali ke projects</a>
      <header className="workspace-heading narrow-heading">
        <div>
          <h1>Siapkan project</h1>
          <p>Konfirmasi ide dan pilih cara Rangkai menyusun planning.</p>
        </div>
      </header>

      <form className="project-form" onSubmit={(event) => void submit(event)} noValidate>
        <fieldset className="form-section idea-section">
          <legend><Lightbulb aria-hidden="true" /> Ide awal</legend>
          <label htmlFor="project-idea">Ide awal</label>
          <textarea
            id="project-idea"
            rows={6}
            value={idea}
            onChange={(event) => {
              setIdea(event.target.value);
              savePendingIdea(event.target.value);
            }}
            placeholder="Jelaskan software yang ingin kamu rencanakan."
          />
          <p>Ide ini belum dikirim ke AI.</p>
        </fieldset>

        <fieldset className="form-section metadata-section">
          <legend>Detail project</legend>
          <div className="form-grid">
            <label>
              <span>Nama project</span>
              <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Contoh: Kasir Kedai" />
            </label>
            <label>
              <span>Tipe project</span>
              <select value={subtype} onChange={(event) => setSubtype(event.target.value as ProjectSubtype)}>
                <option value="saas_web">SaaS / web application</option>
                <option value="dashboard_internal">Dashboard / internal tool</option>
                <option value="ecommerce_pos">E-commerce / POS</option>
                <option value="landing_company">Landing page / company profile</option>
                <option value="community_content">Community / content platform</option>
                <option value="custom">Custom</option>
              </select>
            </label>
            <label>
              <span>Kedalaman planning</span>
              <select value={planningDepth} onChange={(event) => setPlanningDepth(event.target.value as PlanningDepth)}>
                <option value="quick">Quick</option>
                <option value="standard">Standard</option>
                <option value="deep">Deep</option>
              </select>
            </label>
            <label>
              <span>Gaya engineering</span>
              <select value={engineeringStyle} onChange={(event) => setEngineeringStyle(event.target.value as EngineeringStyle)}>
                <option value="lean">Lean</option>
                <option value="balanced">Balanced</option>
                <option value="rigorous">Rigorous</option>
              </select>
            </label>
            <label>
              <span>Bahasa output</span>
              <select value={outputLanguage} onChange={(event) => setOutputLanguage(event.target.value as OutputLanguage)}>
                <option value="id">Bahasa Indonesia</option>
                <option value="en">English</option>
              </select>
            </label>
          </div>
        </fieldset>

        {error ? <p className="inline-error" role="alert">{error}</p> : null}
        <div className="form-actions">
          <a className="secondary-button" href="/app">Batal</a>
          <button className="primary-button" type="submit" disabled={busy}>
            {busy ? "Membuat project..." : "Buat project"}
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
      </form>
    </div>
  );
}
