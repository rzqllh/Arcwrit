import type {
  EngineeringStyle,
  OutputLanguage,
  PlanningDepth,
  ProjectSubtype,
} from "@rangkai/shared";
import { ArrowLeft, ArrowRight, Lightbulb, Lock, SlidersHorizontal } from "lucide-react";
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
      localStorage.setItem(`rangkai_project_idea_${project.id}`, idea.trim());
      clearPendingIdea();
      navigate(`/app/project/${project.id}/builder`, true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Project gagal dibuat.");
      setBusy(false);
    }
  }

  return (
    <div className="new-project-page">
      <a className="back-link" href="/app">
        <ArrowLeft size={16} aria-hidden="true" />
        <span>Kembali ke projects</span>
      </a>

      <header className="workspace-heading narrow-heading">
        <div>
          <h1 className="editorial-page-title">Siapkan project</h1>
          <p>Konfirmasi ide dan pilih cara Rangkai menyusun planning.</p>
        </div>
      </header>

      <form className="project-form" onSubmit={(event) => void submit(event)} noValidate>
        {/* Card 1: Ide Awal */}
        <section className="form-card idea-section">
          <div className="form-card-header">
            <div className="form-card-title-group">
              <div className="form-card-icon-box">
                <Lightbulb size={16} aria-hidden="true" />
              </div>
              <h2 className="form-card-title">Ide software</h2>
            </div>
            <span className="card-badge">Langkah 1</span>
          </div>

          <div className="form-field">
            <label htmlFor="project-idea" className="field-label">
              Ide awal
            </label>
            <textarea
              id="project-idea"
              rows={5}
              value={idea}
              onChange={(event) => {
                setIdea(event.target.value);
                savePendingIdea(event.target.value);
                if (error) setError(null);
              }}
              placeholder="Jelaskan software yang ingin kamu rencanakan..."
              className="form-textarea"
            />
          </div>

          <div className="field-privacy-note">
            <Lock size={12} aria-hidden="true" />
            <span>Ide ini belum dikirim ke AI.</span>
          </div>
        </section>

        {/* Card 2: Detail Project */}
        <section className="form-card metadata-section">
          <div className="form-card-header">
            <div className="form-card-title-group">
              <div className="form-card-icon-box">
                <SlidersHorizontal size={16} aria-hidden="true" />
              </div>
              <h2 className="form-card-title">Detail konfigurasi</h2>
            </div>
            <span className="card-badge">Konfigurasi</span>
          </div>

          <div className="form-grid">
            <div className="form-field form-field-wide">
              <label htmlFor="project-name" className="field-label">
                Nama project
              </label>
              <input
                id="project-name"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  if (error) setError(null);
                }}
                placeholder="Contoh: Kasir Kedai"
                className="form-input"
              />
            </div>

            <div className="form-field">
              <label htmlFor="project-subtype" className="field-label">
                Tipe project
              </label>
              <select
                id="project-subtype"
                value={subtype}
                onChange={(event) => setSubtype(event.target.value as ProjectSubtype)}
                className="form-select"
              >
                <option value="saas_web">SaaS / Web Application</option>
                <option value="dashboard_internal">Dashboard / Internal Tool</option>
                <option value="ecommerce_pos">E-commerce / POS</option>
                <option value="landing_company">Landing Page / Company Profile</option>
                <option value="community_content">Community / Content Platform</option>
                <option value="custom">Custom</option>
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="project-planning-depth" className="field-label">
                Kedalaman planning
              </label>
              <select
                id="project-planning-depth"
                value={planningDepth}
                onChange={(event) => setPlanningDepth(event.target.value as PlanningDepth)}
                className="form-select"
              >
                <option value="quick">Quick (Ringkas & Cepat)</option>
                <option value="standard">Standard (Terstruktur Seimbang)</option>
                <option value="deep">Deep (Detail & Komprehensif)</option>
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="project-engineering-style" className="field-label">
                Gaya engineering
              </label>
              <select
                id="project-engineering-style"
                value={engineeringStyle}
                onChange={(event) => setEngineeringStyle(event.target.value as EngineeringStyle)}
                className="form-select"
              >
                <option value="lean">Lean (MVP Tanpa Bloat)</option>
                <option value="balanced">Balanced (Praktis & Robust)</option>
                <option value="rigorous">Rigorous (Strict Typing & RLS)</option>
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="project-output-language" className="field-label">
                Bahasa output
              </label>
              <select
                id="project-output-language"
                value={outputLanguage}
                onChange={(event) => setOutputLanguage(event.target.value as OutputLanguage)}
                className="form-select"
              >
                <option value="id">Bahasa Indonesia</option>
                <option value="en">English</option>
              </select>
            </div>
          </div>
        </section>

        {error ? (
          <div className="form-error-banner" role="alert">
            <span>{error}</span>
          </div>
        ) : null}

        <div className="form-actions">
          <a className="secondary-button form-cancel-btn" href="/app">
            Batal
          </a>
          <button className="primary-button form-submit-btn" type="submit" disabled={busy}>
            <span>{busy ? "Membuat project..." : "Buat project"}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </form>
    </div>
  );
}

