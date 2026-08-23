import {
  ArrowRight,
  Braces,
  Cpu,
  FileCheck2,
  GitBranch,
  Lock,
  ShieldCheck,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";
import { useState, type FormEvent } from "react";

import { AdapterShowcase } from "../components/landing/adapter-showcase";
import { ArtifactInspectorGsap } from "../components/landing/artifact-inspector-gsap";
import { LandingHeroShowcase } from "../components/landing/landing-hero-showcase";
import { LandingPricingPreview } from "../components/landing/landing-pricing-preview";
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
    <div className="landing-page craft-editorial-root">
      {/* Skip Navigation Link for Accessibility */}
      <a href="#main-content" className="skip-link">
        Loncat ke konten utama
      </a>

      {/* Global Public Editorial Header */}
      <header className="public-header">
        <a className="wordmark" href="/" aria-label="Rangkai, halaman utama">
          <Braces aria-hidden="true" />
          <span>Rangkai</span>
        </a>
        <nav aria-label="Navigasi utama" className="public-nav">
          <a href="#cara-kerja">Cara kerja</a>
          <a href="#signature-artifact">Mekanisme</a>
          <a href="#adapters">Adapters</a>
          <a href="#pricing">Harga</a>
        </nav>
        <div className="header-actions">
          <a className="login-link" href="/login">
            Masuk
          </a>
          <a className="primary-button header-cta" href="/login?returnTo=%2Fapp%2Fnew">
            Mulai Gratis
          </a>
        </div>
      </header>

      <main id="main-content">
        {/* ================================================================= */}
        {/* HERO SECTION: Split-Screen Interactive Showcase                  */}
        {/* ================================================================= */}
        <section className="landing-hero-split" aria-labelledby="hero-title">
          <div className="hero-left-column">
            <div className="hero-eyebrow">
              <Sparkles size={13} aria-hidden="true" />
              <span>Arsitektur Software untuk AI Coding</span>
            </div>

            <h1 id="hero-title" className="hero-editorial-title">
              Ide mentah masuk. <br />
              <span className="serif-highlight">Blueprint siap bangun</span> keluar.
            </h1>

            <p className="hero-summary-copy">
              Rangkai mengurai ide acak menjadi blueprint terstruktur dan Build Pack siap eksekusi coding agent sebelum baris kode pertama ditulis.
            </p>

            {/* Quick Idea Composer Form */}
            <form id="hero-composer" className="hero-composer-box" onSubmit={submit} noValidate>
              <label htmlFor="hero-idea-input" className="composer-label">
                Ide software kamu
              </label>
              <div className="composer-input-wrapper">
                <textarea
                  id="hero-idea-input"
                  name="idea"
                  value={idea}
                  onChange={(event) => {
                    setIdea(event.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Contoh: Aplikasi kasir warung dengan pembayaran QRIS dan stok otomatis..."
                  rows={3}
                  aria-describedby={error ? "idea-error idea-help" : "idea-help"}
                  aria-invalid={Boolean(error)}
                />
              </div>

              <div className="composer-action-row">
                <p id="idea-help" className="privacy-reassurance">
                  <Lock size={12} aria-hidden="true" /> Belum ada AI yang dipanggil pada tahap ini.
                </p>
                <button className="primary-button hero-submit-btn" type="submit">
                  Mulai merangkai <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>

              {error && (
                <p id="idea-error" className="form-error" role="alert">
                  {error}
                </p>
              )}
            </form>

            {/* Supported Agent Ecosystem Strip */}
            <div className="hero-agent-strip">
              <span className="agent-strip-label">Kompatibel dengan:</span>
              <div className="agent-pill-row">
                <span className="agent-badge-pill">
                  <Terminal size={12} aria-hidden="true" /> Claude Code
                </span>
                <span className="agent-badge-pill">
                  <Cpu size={12} aria-hidden="true" /> Gemini Antigravity
                </span>
                <span className="agent-badge-pill">
                  <FileCheck2 size={12} aria-hidden="true" /> OpenAI Codex
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Live Rangkai Workspace Workbench */}
          <div className="hero-right-column">
            <LandingHeroShowcase onSelectPreset={(val) => setIdea(val)} />
          </div>
        </section>

        {/* ================================================================= */}
        {/* SECTION 1: THE PROBLEM (Ambiguity & Context Collapse)             */}
        {/* ================================================================= */}
        <section id="cara-kerja" className="problem-breakdown-section" aria-labelledby="problem-title">
          <div className="problem-container">
            <div className="section-head-center">
              <div className="section-eyebrow">
                <Zap size={13} aria-hidden="true" />
                <span>Masalah AI Coding Saat Ini</span>
              </div>
              <h2 id="problem-title" className="section-headline">
                Mengapa prompt panjang tetap menghasilkan kode yang berantakan?
              </h2>
              <p className="section-subtext">
                Coding agent tidak gagal karena bodoh. Mereka gagal karena ide yang dimasukkan masih menyimpan ratusan asumsi yang bertentangan.
              </p>
            </div>

            <div className="problem-cards-grid">
              <div className="problem-card">
                <div className="problem-card-num">01</div>
                <h3>Context Collapse & Halusinasi</h3>
                <p>
                  Satu prompt panjang mencampuradukkan kebutuhan bisnis, tabel database, dan gaya UI. Agent menebak relasi yang tidak pernah kamu putuskan.
                </p>
                <div className="problem-contrast">
                  <span className="contrast-bad">Prompt Biasa: Menebak skema data liar</span>
                  <span className="contrast-good">Rangkai: Mengunci entitas kanonikal</span>
                </div>
              </div>

              <div className="problem-card">
                <div className="problem-card-num">02</div>
                <h3>Keputusan Saling Bertentangan</h3>
                <p>
                  Di awal ingin MVP sederhana tanpa login, tapi di tengah prompt meminta multi-tenant workspace. Agent bingung dan menghasilkan arsitektur tambal-sulam.
                </p>
                <div className="problem-contrast">
                  <span className="contrast-bad">Prompt Biasa: Kontradiksi tersembunyi</span>
                  <span className="contrast-good">Rangkai: Gap & contradiction detector</span>
                </div>
              </div>

              <div className="problem-card">
                <div className="problem-card-num">03</div>
                <h3>Scope Creep Tanpa Batas</h3>
                <p>
                  Fitur pelengkap mendominasi waktu kerja, sementara alur utama belum berfungsi. Agent menghabiskan ribuan token untuk hal yang tidak penting.
                </p>
                <div className="problem-contrast">
                  <span className="contrast-bad">Prompt Biasa: Kehilangan batas MVP</span>
                  <span className="contrast-good">Rangkai: Prioritas Must/Should/Could</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* SECTION 2: SIGNATURE PINNED ARTIFACT INSPECTOR (GSAP SEQUENCE)    */}
        {/* ================================================================= */}
        <ArtifactInspectorGsap />

        {/* ================================================================= */}
        {/* SECTION 3: ONE TRUTH -> THREE AGENT ADAPTERS                      */}
        {/* ================================================================= */}
        <div id="adapters">
          <AdapterShowcase />
        </div>

        {/* ================================================================= */}
        {/* SECTION 4: PROVENANCE & ENGINE PRINCIPLES                         */}
        {/* ================================================================= */}
        <section className="engine-principles-section" aria-labelledby="principles-title">
          <div className="principles-container">
            <div className="section-head-center">
              <div className="section-eyebrow">
                <ShieldCheck size={13} aria-hidden="true" />
                <span>Prinsip Arsitektur Rangkai</span>
              </div>
              <h2 id="principles-title" className="section-headline">
                Bukan sekadar chat AI. Sebuah sistem perencanaan terverifikasi.
              </h2>
              <p className="section-subtext">
                Rangkai dibangun di atas kepastian matematika dan struktur data yang stabil, bukan spekulasi token.
              </p>
            </div>

            <div className="principles-grid">
              <div className="principle-item">
                <div className="principle-icon-box">
                  <GitBranch size={20} aria-hidden="true" />
                </div>
                <h4>Eksplisit: Confirmed vs Assumed vs Unresolved</h4>
                <p>
                  Kamu selalu tahu bagian mana dari software yang sudah final, mana yang merupakan rekomendasi default AI, dan mana yang masih terbuka.
                </p>
              </div>

              <div className="principle-item">
                <div className="principle-icon-box">
                  <FileCheck2 size={20} aria-hidden="true" />
                </div>
                <h4>Validasi Skema Zod & Deterministic Engine</h4>
                <p>
                  Setiap output Build Pack divalidasi dengan skema TypeScript ketat. Tidak ada format teks rusak yang membuat agent gagal membaca instruksi.
                </p>
              </div>

              <div className="principle-item">
                <div className="principle-icon-box">
                  <Sparkles size={20} aria-hidden="true" />
                </div>
                <h4>Human-Controlled Propagation</h4>
                <p>
                  Saat mengedit blueprint, AI mengusulkan structured patch. Kamu memegang kendali penuh untuk menerima, memilih, atau menolak usulan.
                </p>
              </div>

              <div className="principle-item">
                <div className="principle-icon-box">
                  <Lock size={20} aria-hidden="true" />
                </div>
                <h4>Privasi & Kunci Sendiri (BYOK AES-256-GCM)</h4>
                <p>
                  Gunakan kuota hosted atau kunci Gemini milikmu sendiri. Kunci dienkripsi di server dengan AES-256-GCM dan tidak pernah dicatat dalam log.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* SECTION 5: CALM TRANSPARENT PRICING                               */}
        {/* ================================================================= */}
        <LandingPricingPreview />

        {/* ================================================================= */}
        {/* SECTION 6: FINAL CIRCULAR CTA                                     */}
        {/* ================================================================= */}
        <section className="final-circular-cta-section" aria-labelledby="cta-title">
          <div className="cta-container">
            <div className="cta-card">
              <div className="cta-content">
                <div className="section-eyebrow">
                  <Sparkles size={13} aria-hidden="true" />
                  <span>Mulai Rangkai Sekarang</span>
                </div>
                <h2 id="cta-title" className="cta-headline">
                  Ubah ide acak jadi Build Pack yang siap dikerjakan.
                </h2>
                <p className="cta-desc">
                  Mulai dari bahasa sehari-hari. Dapatkan blueprint lengkap dan instruksi agent siap pakai dalam hitungan menit.
                </p>

                <form className="cta-inline-composer" onSubmit={submit} noValidate>
                  <div className="cta-input-group">
                    <input
                      type="text"
                      value={idea}
                      onChange={(e) => {
                        setIdea(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Tulis ide software kamu di sini..."
                      aria-label="Tulis ide software untuk mulai sekarang"
                    />
                    <button type="submit" className="primary-button cta-submit-btn">
                      Mulai Sekarang <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Global Public Editorial Footer */}
      <footer className="public-footer">
        <div className="footer-top-row">
          <div className="footer-brand">
            <a className="wordmark" href="/" aria-label="Rangkai">
              <Braces aria-hidden="true" />
              <span>Rangkai</span>
            </a>
            <p className="footer-tagline">
              Ubah ide acak jadi Build Pack yang siap dikerjakan.
            </p>
          </div>

          <div className="footer-nav-groups">
            <div className="footer-nav-col">
              <strong>Produk</strong>
              <a href="#cara-kerja">Cara Kerja</a>
              <a href="#signature-artifact">Mekanisme</a>
              <a href="#adapters">Agent Adapters</a>
              <a href="#pricing">Harga</a>
            </div>
            <div className="footer-nav-col">
              <strong>Legal & Privasi</strong>
              <a href="/privacy">Kebijakan Privasi</a>
              <a href="/terms">Syarat & Ketentuan</a>
              <a href="/app/settings/ai">BYOK Security</a>
            </div>
          </div>
        </div>

        <div className="footer-bottom-row">
          <span>&copy; {new Date().getFullYear()} Rangkai. Hak cipta dilindungi.</span>
          <span className="footer-status-pill">
            <a href="https://rangkai.statuspage.io" className="footer-status-link" target="_blank" rel="noopener noreferrer">
              Status sistem
            </a>
          </span>
        </div>
      </footer>
    </div>
  );
}
