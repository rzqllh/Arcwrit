import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, FileCheck2, GitBranch, Lock, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AdapterShowcase } from "../components/landing/adapter-showcase";
import { ClaudeIcon, GeminiIcon, OpenAIIcon } from "../components/landing/ai-brand-icons";
import { ArtifactInspectorGsap } from "../components/landing/artifact-inspector-gsap";
import { LandingHeroShowcase } from "../components/landing/landing-hero-showcase";
import { LandingPricingPreview } from "../components/landing/landing-pricing-preview";
import { navigate } from "../lib/navigation";
import { readPendingIdea, savePendingIdea } from "../lib/pending-idea";

gsap.registerPlugin(ScrollTrigger);


export function LandingPage() {
  const [idea, setIdea] = useState(() => readPendingIdea() ?? "");
  const [error, setError] = useState<string | null>(null);
  const [activeNav, setActiveNav] = useState<string>("cara-kerja");
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !("IntersectionObserver" in window)) {
      return;
    }

    const sectionIds = ["cara-kerja", "signature-artifact", "adapters", "pricing"];
    const observer = new window.IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveNav(entry.target.id);
          }
        });
      },
      { rootMargin: "-15% 0px -65% 0px", threshold: 0.1 }
    );

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  // GSAP scroll-triggered section entrance animations
  useEffect(() => {
    if (typeof window === "undefined") return;

    // Respect prefers-reduced-motion
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      // Section entrance reveals
      const sections = rootRef.current?.querySelectorAll(
        ".problem-breakdown-section, .adapter-showcase-section, .engine-principles-section, .pricing-preview-section, .final-circular-cta-section"
      );

      sections?.forEach((section) => {
        gsap.from(section, {
          y: 24,
          opacity: 0,
          duration: 0.6,
          ease: "power2.out",
          scrollTrigger: {
            trigger: section,
            start: "top 85%",
            once: true,
          },
        });
      });

      // Staggered problem log entries
      const logEntries = rootRef.current?.querySelectorAll(
        ".problem-log-entry"
      );
      if (logEntries && logEntries.length > 0) {
        gsap.from(logEntries, {
          y: 16,
          opacity: 0,
          duration: 0.4,
          stagger: 0.12,
          ease: "power2.out",
          scrollTrigger: {
            trigger: logEntries[0],
            start: "top 80%",
            once: true,
          },
        });
      }

      // Staggered principles grid items
      const principleItems = rootRef.current?.querySelectorAll(
        ".principle-item"
      );
      if (principleItems && principleItems.length > 0) {
        gsap.from(principleItems, {
          y: 20,
          opacity: 0,
          duration: 0.5,
          stagger: 0.1,
          ease: "power2.out",
          scrollTrigger: {
            trigger: principleItems[0],
            start: "top 80%",
            once: true,
          },
        });
      }
    }, rootRef);

    return () => ctx.revert();
  }, []);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const clean = idea.trim();
    if (!clean) {
      setError("Ceritain dulu ide software kamu biar bisa kita urai.");
      return;
    }

    savePendingIdea(idea);
    navigate("/login?returnTo=%2Fapp%2Fnew");
  }

  return (
    <div className="landing-page craft-editorial-root" ref={rootRef}>
      {/* Skip Navigation Link for Accessibility */}
      <a href="#main-content" className="skip-link">
        Loncat ke konten utama
      </a>

      {/* Global Public Editorial Header - Sticky Frosted Glass Navigation Bar */}
      <header className="public-header sticky-header">
        <div className="public-header-inner">
          <a className="wordmark" href="/" aria-label="Rangkai, halaman utama">
            <img
              src="/favicon.png"
              alt=""
              width="32"
              height="32"
              className="brand-logo-img"
              aria-hidden="true"
            />
            <span className="brand-title">Rangkai</span>
            <span className="brand-badge-pill">Beta</span>
          </a>
          <nav aria-label="Navigasi utama" className="public-nav">
            <a
              href="#cara-kerja"
              className={`nav-item-link ${activeNav === "cara-kerja" ? "is-active" : ""}`}
            >
              Cara kerja
            </a>
            <a
              href="#signature-artifact"
              className={`nav-item-link ${activeNav === "signature-artifact" ? "is-active" : ""}`}
            >
              Mekanisme
            </a>
            <a
              href="#adapters"
              className={`nav-item-link ${activeNav === "adapters" ? "is-active" : ""}`}
            >
              Adapters
            </a>
            <a
              href="#pricing"
              className={`nav-item-link ${activeNav === "pricing" ? "is-active" : ""}`}
            >
              Harga
            </a>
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
        {/* HERO SECTION: Developer/Builder Engineering Canvas                */}
        {/* ================================================================= */}
        <section className="landing-hero-split" aria-labelledby="hero-title">
          <div className="hero-left-column">
            <h1 id="hero-title" className="hero-editorial-title">
              Idemu masih ngambang. <br />
              <strong className="headline-accent">Rangkai</strong> bikin itu jadi solid
            </h1>

            <p className="hero-summary-copy">
              Biar agent bisa langsung eksekusi, Rangkai memastikan setiap detail penting terekam: mulai dari alur utama, struktur fitur, data yang dibutuhkan, hingga format output yang agent butuhkan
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
                  Urai Ide Sekarang <span className="btn-arrow" aria-hidden="true">→</span>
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
              <span className="agent-strip-label">format output cocok langsung buat:</span>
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

          {/* Right Column: Terminal Artifact Generation Stream */}
          <div className="hero-right-column">
            <LandingHeroShowcase onSelectPreset={(val) => setIdea(val)} />
          </div>
        </section>

        {/* ================================================================= */}
        {/* SECTION 1: PROBLEM DIAGNOSIS (STACKED TERMINAL LOGS)              */}
        {/* ================================================================= */}
        <section id="cara-kerja" className="problem-breakdown-section" aria-labelledby="problem-title">
          <div className="problem-container">
            <div className="section-head-center">
              <h2 id="problem-title" className="section-headline">
                Kenapa prompt panjang masih menghasilkan kode yang berantakan?
              </h2>
              <p className="section-subtext">
                Masalahnya jarang ada di agent-nya. Biasanya ada di ide itu sendiri: penuh asumsi tersembunyi yang belum pernah kamu putuskan.
              </p>
            </div>

            <div className="problem-terminal-logs" aria-label="Daftar masalah pada prompt tanpa Rangkai">
              <div className="problem-log-entry">
                <div className="log-header">
                  <span className="log-tag-warn">[warn]</span>
                  <h3 className="log-title">Satu prompt, seribu asumsi liar</h3>
                </div>
                <p className="log-desc">
                  Kebutuhan bisnis, skema database, dan gaya UI semuanya tercampur jadi satu. Agent menebak arsitektur yang tidak pernah kamu tentukan.
                </p>
                <div className="log-contrast">
                  <div className="contrast-line contrast-bad">
                    <span className="contrast-label">tanpa Rangkai</span>
                    <span className="contrast-arrow">→</span>
                    <span className="contrast-detail">agent menebak sesuka hati</span>
                  </div>
                  <div className="contrast-line contrast-good">
                    <span className="contrast-label">dengan Rangkai</span>
                    <span className="contrast-arrow">→</span>
                    <span className="contrast-detail">entitas dikunci sebelum coding</span>
                  </div>
                </div>
              </div>

              <div className="problem-log-entry">
                <div className="log-header">
                  <span className="log-tag-warn">[warn]</span>
                  <h3 className="log-title">Keputusan yang saling bertentangan</h3>
                </div>
                <p className="log-desc">
                  Di awal minta MVP tanpa login, di tengah prompt minta multi-tenant workspace. Agent bingung, hasilnya arsitektur tambal-sulam.
                </p>
                <div className="log-contrast">
                  <div className="contrast-line contrast-bad">
                    <span className="contrast-label">tanpa Rangkai</span>
                    <span className="contrast-arrow">→</span>
                    <span className="contrast-detail">kontradiksi tersembunyi</span>
                  </div>
                  <div className="contrast-line contrast-good">
                    <span className="contrast-label">dengan Rangkai</span>
                    <span className="contrast-arrow">→</span>
                    <span className="contrast-detail">konflik terdeteksi lebih awal</span>
                  </div>
                </div>
              </div>

              <div className="problem-log-entry">
                <div className="log-header">
                  <span className="log-tag-warn">[warn]</span>
                  <h3 className="log-title">Fitur sampingan duluan, inti belakangan</h3>
                </div>
                <p className="log-desc">
                  Yang seharusnya jadi MVP berubah jadi proyek 3 bulan. Agent menghabiskan ribuan token untuk hal yang tidak penting.
                </p>
                <div className="log-contrast">
                  <div className="contrast-line contrast-bad">
                    <span className="contrast-label">tanpa Rangkai</span>
                    <span className="contrast-arrow">→</span>
                    <span className="contrast-detail">batas MVP kabur</span>
                  </div>
                  <div className="contrast-line contrast-good">
                    <span className="contrast-label">dengan Rangkai</span>
                    <span className="contrast-arrow">→</span>
                    <span className="contrast-detail">must / should / could jelas</span>
                  </div>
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
              <h2 id="principles-title" className="section-headline">
                Ini sistem perencanaan dengan struktur nyata: setiap keputusan tercatat, bukan sekadar dijawab lewat chat.
              </h2>
              <p className="section-subtext">
                Setiap keputusan dicatat, divalidasi, dan bisa dilacak ke baris tugas di Build Pack akhir.
              </p>
            </div>

            <div className="principles-grid">
              {/* Large item 1 (left column, row 1) */}
              <div className="principle-item">
                <div className="principle-icon-box">
                  <GitBranch size={20} aria-hidden="true" />
                </div>
                <h4>Confirmed vs Assumed vs Unresolved</h4>
                <p>
                  Kamu selalu tahu mana yang sudah final, mana rekomendasi AI, dan mana yang masih perlu diputuskan. Tidak ada yang tersembunyi di balik prose panjang.
                </p>
              </div>

              {/* Small item 1 (right column, row 1) */}
              <div className="principle-item">
                <div className="principle-icon-box">
                  <FileCheck2 size={20} aria-hidden="true" />
                </div>
                <h4>Output tervalidasi dengan Zod</h4>
                <p>
                  Setiap Build Pack divalidasi dengan Zod sebelum sampai ke agent-mu: format rusak tidak akan lolos.
                </p>
              </div>

              {/* Large item 2 (left column, row 2) */}
              <div className="principle-item">
                <div className="principle-icon-box">
                  <ShieldCheck size={20} aria-hidden="true" />
                </div>
                <h4>AI mengusulkan, kamu yang memutuskan</h4>
                <p>
                  Saat blueprint diedit, AI memberi patch terstruktur beserta ringkasan dampaknya. Kamu yang pilih mana yang mau diterapkan.
                </p>
              </div>

              {/* Small item 2 (right column, row 2) */}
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
              <img
                src="/favicon.png"
                alt=""
                width="28"
                height="28"
                className="brand-logo-img"
                aria-hidden="true"
              />
              <span className="brand-title">Rangkai</span>
            </a>
            <p className="footer-tagline">
              Rangkai: dari ide mentah ke instruksi yang siap dieksekusi agent.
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
