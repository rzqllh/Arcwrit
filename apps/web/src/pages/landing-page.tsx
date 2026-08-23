import { ArrowRight, Braces, Layers3 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { BlueprintPreview } from "../components/blueprint-preview";
import { navigate } from "../lib/navigation";
import { readPendingIdea, savePendingIdea } from "../lib/pending-idea";

export function LandingPage() {
  const [idea, setIdea] = useState(() => readPendingIdea() ?? "");
  const [error, setError] = useState<string | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!idea.trim()) {
      setError("Tulis ide software yang ingin kamu rapikan.");
      return;
    }

    savePendingIdea(idea);
    navigate("/login?returnTo=%2Fapp%2Fnew");
  }

  return (
    <div className="landing-page">
      <header className="public-header">
        <a className="wordmark" href="/" aria-label="Rangkai, halaman utama">
          <Braces aria-hidden="true" />
          Rangkai
        </a>
        <nav aria-label="Navigasi utama">
          <a href="#cara-kerja">Cara kerja</a>
          <a href="#hasil">Hasil</a>
          <a className="text-link" href="/login">
            Masuk
          </a>
        </nav>
      </header>

      <main id="main-content">
        <section className="landing-hero" aria-labelledby="landing-title">
          <div className="hero-copy">
            <h1 id="landing-title">Ide mentah masuk. Blueprint siap bangun keluar.</h1>
            <p>
              Rangkai membantu beginner dan intermediate AI coding mengubah ide
              software yang belum jelas menjadi rencana terstruktur sebelum coding
              dimulai.
            </p>

            <form className="idea-composer" onSubmit={submit} noValidate>
              <label htmlFor="idea">Ide software kamu</label>
              <textarea
                id="idea"
                name="idea"
                value={idea}
                onChange={(event) => {
                  setIdea(event.target.value);
                  if (error) setError(null);
                }}
                placeholder="Contoh: Saya ingin aplikasi kasir sederhana untuk warung yang bisa mencatat transaksi dan stok."
                rows={5}
                aria-describedby={error ? "idea-error idea-help" : "idea-help"}
                aria-invalid={Boolean(error)}
              />
              <div className="composer-footer">
                <p id="idea-help">Belum ada AI yang dijalankan pada tahap ini.</p>
                <button className="primary-button" type="submit">
                  Mulai merangkai <ArrowRight aria-hidden="true" />
                </button>
              </div>
              {error ? (
                <p id="idea-error" className="form-error" role="alert">
                  {error}
                </p>
              ) : null}
            </form>
          </div>

          <BlueprintPreview />
        </section>

        <section id="cara-kerja" className="process-section" aria-labelledby="process-title">
          <div>
            <h2 id="process-title">Ketidakjelasan diurai, bukan ditebak.</h2>
            <p>
              Pertanyaan adaptif menjaga proses tetap fokus. Jawabanmu memperbarui
              blueprint yang bisa dibaca dan diedit.
            </p>
          </div>
          <ol className="process-list">
            <li><span>Tulis</span><strong>Mulai dari bahasa sehari-hari.</strong></li>
            <li><span>Jawab</span><strong>Jernihkan keputusan satu per satu.</strong></li>
            <li><span>Bangun</span><strong>Berikan Build Pack ke coding agent.</strong></li>
          </ol>
        </section>

        <section id="hasil" className="output-section" aria-labelledby="output-title">
          <Layers3 aria-hidden="true" />
          <div>
            <h2 id="output-title">Bukan sekadar chat. Sebuah artefak kerja.</h2>
            <p>
              Hasil akhirnya adalah blueprint terstruktur yang dapat diedit dan Build
              Pack yang siap diberikan kepada coding agent.
            </p>
          </div>
          <a className="secondary-button" href="#landing-title">
            Mulai dari ide kamu <ArrowRight aria-hidden="true" />
          </a>
        </section>
      </main>

      <footer className="public-footer">
        <span>Rangkai</span>
        <span>Rencana lebih jelas sebelum kode pertama.</span>
      </footer>
    </div>
  );
}
