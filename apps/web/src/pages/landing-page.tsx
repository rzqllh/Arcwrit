import {
  ArrowRight,
  Braces,
  FileCheck2,
  GitBranch,
  Lock,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { useState, type FormEvent } from "react";

import { ClaudeIcon, GeminiIcon, OpenAIIcon } from "../components/landing/ai-brand-icons";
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

      {/* Global Public Editorial Header - Sticky Frosted Glass Navigation Bar */}
      <header className="public-header sticky-header">
        <div className="public-header-inner">
          <a className="wordmark" href="/" aria-label="Rangkai, halaman utama">
            <div className="brand-logo-mark" aria-hidden="true">
              <Braces size={16} />
            </div>
            <span className="brand-title">Rangkai</span>
            <span className="brand-badge-pill">Beta</span>
          </a>
          <nav aria-label="Navigasi utama" className="public-nav">
            <a href="#cara-kerja" className="nav-item-link">Cara kerja</a>
            <a href="#signature-artifact" className="nav-item-link">Mekanisme</a>
            <a href="#adapters" className="nav-item-link">Adapters</a>
            <a href="#pricing" className="nav-item-link">Harga</a>
          </nav>
          <div className="header-actions">
            <a className="login-link" href="/login">
              Masuk
            </a>
            <a className="primary-button header-cta" href="/login?returnTo=%2Fapp%2Fnew">
              <span>Mulai Gratis</span>
              <ArrowRight size={14} aria-hidden="true" />
            </a>
          </div>
        </div>
      </header>

      <main id="main-content">
        {/* ================================================================= */}
        {/* HERO SECTION: Split-Screen Interactive Showcase                  */}
        {/* ================================================================= */}
        <section className="landing-hero-split" aria-labelledby="hero-title">
          {/* Ambient Background Glow and Blueprint Grid */}
          <div className="hero-mesh-background" aria-hidden="true" />
          <div className="hero-blueprint-grid" aria-hidden="true" />

          <div className="hero-left-column">
            <div className="hero-eyebrow">
              <span className="eyebrow-pulsing-dot" aria-hidden="true" />
              <Sparkles size={13} aria-hidden="true" />
              <span>Arsitektur AI Coding Anti-Halusinasi</span>
            </div>

            <h1 id="hero-title" className="hero-editorial-title">
              Ide mentah masuk. <br />
              <span className="serif-highlight">Blueprint siap bangun</span> keluar.
            </h1>

            <p className="hero-summary-copy">
              Coding agent sering ngelantur bukan karena mereka bodoh—tapi karena prompt kamu masih menyimpan ratusan asumsi yang belum diputuskan.{" "}
              <span className="brand-pill-inline">
                <Braces size={12} className="inline-brace-icon" aria-hidden="true" />
                <strong>Rangkai</strong>
              </span>{" "}
              mengurai idemu lewat wawancara adaptif dan menguncinya jadi file instruksi yang siap dieksekusi.
            </p>

            {/* Quick Idea Composer Form */}
            <form id="hero-composer" className="hero-composer-box" onSubmit={submit} noValidate>
              <label htmlFor="hero-idea-input" className="composer-label">
                Punya ide software apa hari ini?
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
                  placeholder="Contoh: Aplikasi POS kasir warung kopi dengan QRIS dinamis, manajemen stok otomatis, dan struk WhatsApp..."
                  rows={3}
                  aria-describedby={error ? "idea-error idea-help" : "idea-help"}
                  aria-invalid={Boolean(error)}
                />
              </div>

              <div className="composer-action-row">
                <p id="idea-help" className="privacy-reassurance">
                  <Lock size={12} aria-hidden="true" /> Langsung coba gratis. AI baru dipanggil setelah kamu klik.
                </p>
                <button className="primary-button hero-submit-btn" type="submit">
                  Urai Ide Sekarang <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>

              {error && (
                <p id="idea-error" className="form-error" role="alert">
                  {error}
                </p>
              )}
            </form>

            {/* Supported Agent Ecosystem Strip with Authentic Logos */}
            <div className="hero-agent-strip">
              <span className="agent-strip-label">Format native untuk:</span>
              <div className="agent-pill-row">
                <span className="agent-badge-pill pill-claude">
                  <ClaudeIcon size={14} /> Claude Code
                </span>
                <span className="agent-badge-pill pill-gemini">
                  <GeminiIcon size={14} /> Gemini Antigravity
                </span>
                <span className="agent-badge-pill pill-codex">
                  <OpenAIIcon size={14} /> OpenAI Codex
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
                <span>Masalah yang Sering Terjadi</span>
              </div>
              <h2 id="problem-title" className="section-headline">
                Kenapa prompt panjang masih menghasilkan kode yang berantakan?
              </h2>
              <p className="section-subtext">
                Bukan salah agent-nya. Masalahnya ada di idenya sendiri—penuh asumsi tersembunyi yang belum pernah kamu putuskan.
              </p>
            </div>

            <div className="problem-cards-grid">
              <div className="problem-card">
                <div className="problem-card-num">01</div>
                <h3>Satu prompt, seribu asumsi liar</h3>
                <p>
                  Kebutuhan bisnis, skema database, dan gaya UI semuanya tercampur jadi satu. Agent menebak arsitektur yang tidak pernah kamu tentukan.
                </p>
                <div className="problem-contrast">
                  <span className="contrast-bad">Tanpa Rangkai: Agent menebak sesuka hati</span>
                  <span className="contrast-good">Dengan Rangkai: Entitas dikunci sebelum coding</span>
                </div>
              </div>

              <div className="problem-card">
                <div className="problem-card-num">02</div>
                <h3>Keputusan yang saling bertentangan</h3>
                <p>
                  Di awal minta MVP tanpa login, di tengah prompt minta multi-tenant workspace. Agent bingung, hasilnya arsitektur tambal-sulam.
                </p>
                <div className="problem-contrast">
                  <span className="contrast-bad">Tanpa Rangkai: Kontradiksi tersembunyi</span>
                  <span className="contrast-good">Dengan Rangkai: Konflik terdeteksi lebih awal</span>
                </div>
              </div>

              <div className="problem-card">
                <div className="problem-card-num">03</div>
                <h3>Fitur sampingan duluan, inti belakangan</h3>
                <p>
                  Yang seharusnya jadi MVP berubah jadi proyek 3 bulan. Agent menghabiskan ribuan token untuk hal yang tidak penting.
                </p>
                <div className="problem-contrast">
                  <span className="contrast-bad">Tanpa Rangkai: Batas MVP kabur</span>
                  <span className="contrast-good">Dengan Rangkai: Must / Should / Could jelas</span>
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
                <span>Di Balik Rangkai</span>
              </div>
              <h2 id="principles-title" className="section-headline">
                Bukan sekadar chatbot. Ini sistem perencanaan dengan struktur nyata.
              </h2>
              <p className="section-subtext">
                Setiap keputusan dicatat, divalidasi, dan bisa dilacak ke baris tugas di Build Pack akhir.
              </p>
            </div>

            <div className="principles-grid">
              <div className="principle-item">
                <div className="principle-icon-box">
                  <GitBranch size={20} aria-hidden="true" />
                </div>
                <h4>Confirmed vs Assumed vs Unresolved</h4>
                <p>
                  Kamu selalu tahu mana yang sudah final, mana rekomendasi AI, dan mana yang masih perlu diputuskan. Tidak ada yang tersembunyi di balik prose panjang.
                </p>
              </div>

              <div className="principle-item">
                <div className="principle-icon-box">
                  <FileCheck2 size={20} aria-hidden="true" />
                </div>
                <h4>Output tervalidasi, bukan teks bebas</h4>
                <p>
                  Setiap Build Pack dikompilasi dari state terstruktur dan divalidasi dengan Zod. Format rusak tidak akan sampai ke agent-mu.
                </p>
              </div>

              <div className="principle-item">
                <div className="principle-icon-box">
                  <Sparkles size={20} aria-hidden="true" />
                </div>
                <h4>AI mengusulkan, kamu yang memutuskan</h4>
                <p>
                  Saat blueprint diedit, AI memberi patch terstruktur beserta ringkasan dampaknya. Kamu yang pilih mana yang mau diterapkan.
                </p>
              </div>

              <div className="principle-item">
                <div className="principle-icon-box">
                  <Lock size={20} aria-hidden="true" />
                </div>
                <h4>Kunci Gemini-mu tetap milikmu</h4>
                <p>
                  Pakai kuota hosted atau kunci Gemini sendiri. Jika disimpan, kunci dienkripsi di server dengan AES-256-GCM dan tidak pernah masuk ke log.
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
                  <span>Siap Mulai?</span>
                </div>
                <h2 id="cta-title" className="cta-headline">
                  Ubah ide acak jadi Build Pack yang siap dikerjakan.
                </h2>
                <p className="cta-desc">
                  Tulis ide dalam bahasa sehari-hari. Dapat blueprint dan instruksi agent langsung pakai.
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
                      placeholder="Ide software kamu..."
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
            <a href="https://rangkai.rzqllh-labs.workers.dev/" className="footer-status-link" target="_blank" rel="noopener noreferrer">
              Status sistem
            </a>
          </span>
        </div>
      </footer>
    </div>
  );
}
