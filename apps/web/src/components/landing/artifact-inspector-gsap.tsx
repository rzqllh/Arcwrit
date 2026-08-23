import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  FileCode2,
  GitBranch,
  Layers,
  Sparkles,
  Terminal,
} from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

interface StepData {
  stepNumber: string;
  badge: string;
  badgeType: "warning" | "info" | "success" | "accent";
  title: string;
  headline: string;
  explanation: string;
  visualKind: "idea" | "question" | "blueprint" | "pack";
}

const STEPS: StepData[] = [
  {
    stepNumber: "01",
    badge: "3 Keputusan Belum Jelas",
    badgeType: "warning",
    title: "1. Tulis Ide Mentah",
    headline: "Ide awal hampir selalu bercampur antara bisnis, antarmuka, dan asumsi teknis.",
    explanation:
      "Kalau langsung dimasukkan ke agent, hasilnya tebak-tebakan. Bukan karena agent-nya kurang pintar—tapi karena kamu sendiri belum memutuskan banyak hal.",
    visualKind: "idea",
  },
  {
    stepNumber: "02",
    badge: "1 Pertanyaan Adaptif",
    badgeType: "info",
    title: "2. Urai dengan Pertanyaan Adaptif",
    headline: "Rangkai menanyakan satu keputusan paling krusial yang masih belum terjawab.",
    explanation:
      "Bukan kuesioner panjang 20 pertanyaan. Setiap jawaban langsung memperbarui skor kesiapan dan menentukan pertanyaan berikutnya.",
    visualKind: "question",
  },
  {
    stepNumber: "03",
    badge: "Model Terkonfirmasi",
    badgeType: "success",
    title: "3. Blueprint Terhubung & Terdokumentasi",
    headline: "Struktur terisi otomatis: Product → Module → Feature → Subfeature.",
    explanation:
      "Setiap node punya status eksplisit: confirmed, assumed, atau unresolved. Kamu tahu persis mana yang sudah aman dan mana yang masih perlu diputuskan.",
    visualKind: "blueprint",
  },
  {
    stepNumber: "04",
    badge: "Agent-Ready Output",
    badgeType: "accent",
    title: "4. Build Pack Siap Bangun",
    headline: "Bukan PRD statis—tapi file instruksi yang agent langsung bisa eksekusi.",
    explanation:
      "Diekspor ke AGENTS.md, GEMINI.md, atau CLAUDE.md dengan urutan task, batas scope, dan kriteria penerimaan yang sudah dikunci.",
    visualKind: "pack",
  },
];

export function ArtifactInspectorGsap() {
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [isReducedMotion, setIsReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setIsReducedMotion(mediaQuery.matches);

    const handler = (event: MediaQueryListEvent) => setIsReducedMotion(event.matches);
    mediaQuery.addEventListener("change", handler);
    return () => mediaQuery.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    if (isReducedMotion || !containerRef.current || !triggerRef.current) return;

    // Only activate GSAP scroll pinning on desktop viewports (min-width 1024px)
    if (window.innerWidth < 1024) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: triggerRef.current,
        start: "top top",
        end: "+=2400",
        pin: true,
        scrub: 0.5,
        onUpdate: (self) => {
          const progress = self.progress;
          const step = Math.min(Math.floor(progress * STEPS.length), STEPS.length - 1);
          setActiveStepIndex(step);
        },
      });
    }, containerRef);

    return () => {
      ctx.revert();
    };
  }, [isReducedMotion]);

  const currentStep = STEPS[activeStepIndex];

  return (
    <section
      ref={containerRef}
      id="signature-artifact"
      className="signature-inspector-section"
      aria-labelledby="inspector-section-title"
    >
      <div ref={triggerRef} className="inspector-pinned-container">
        {/* Section Header */}
        <div className="inspector-header">
          <div className="section-eyebrow">
            <Sparkles size={13} aria-hidden="true" />
            <span>Mekanisme Transformasi Rangkai</span>
          </div>
          <h2 id="inspector-section-title" className="section-headline">
            Dari satu kalimat samar ke artefak siap bangun.
          </h2>
          <p className="section-subtext">
            Lihat langkah konkret yang Rangkai lakukan—dari ambiguitas sampai Build Pack yang bisa langsung dijalankan agent.
          </p>
        </div>

        {/* Step Progression Pills (Interactive on click & sync with scroll) */}
        <div className="inspector-stepper-nav" role="tablist" aria-label="Langkah Transformasi">
          {STEPS.map((s, idx) => (
            <button
              key={s.stepNumber}
              type="button"
              role="tab"
              aria-selected={idx === activeStepIndex}
              className={`stepper-pill ${idx === activeStepIndex ? "is-active" : ""}`}
              onClick={() => setActiveStepIndex(idx)}
            >
              <span className="pill-num">{s.stepNumber}</span>
              <span className="pill-title">{s.title}</span>
            </button>
          ))}
        </div>

        {/* 2-Column Inspector Stage */}
        <div className="inspector-stage-grid">
          {/* Left Column: Narrative Explanations */}
          <div className="inspector-narrative">
            <div className={`step-badge-tag badge-${currentStep.badgeType}`}>
              {currentStep.badge}
            </div>
            <h3 className="narrative-headline">{currentStep.headline}</h3>
            <p className="narrative-body">{currentStep.explanation}</p>

            <div className="narrative-footer">
              <span className="step-counter">
                Tahap {activeStepIndex + 1} dari {STEPS.length}
              </span>
              <div className="stepper-dots" aria-hidden="true">
                {STEPS.map((_, i) => (
                  <span
                    key={i}
                    className={`stepper-dot ${i === activeStepIndex ? "is-active" : ""}`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Dynamic Live Artifact Viewport */}
          <div className="inspector-artifact-viewport" aria-live="polite">
            <div className="artifact-frame-header">
              <div className="frame-meta">
                <Layers size={14} aria-hidden="true" />
                <span>Rangkai Artifact Engine</span>
              </div>
              <span className="frame-tag">State: {currentStep.visualKind.toUpperCase()}</span>
            </div>

            <div className="artifact-frame-content">
              <AnimatePresence mode="wait">
                {currentStep.visualKind === "idea" && (
                  <motion.div
                    key="step-idea"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.25 }}
                    className="artifact-card card-raw-idea"
                  >
                    <div className="card-label">Input Awal Pengguna:</div>
                    <blockquote className="idea-quote">
                      &ldquo;Saya mau bikin platform donasi untuk komunitas dengan verifikasi otomatis dan notifikasi WhatsApp ke donatur.&rdquo;
                    </blockquote>
                    <div className="ambiguity-alert">
                      <AlertCircle size={14} className="alert-icon" aria-hidden="true" />
                      <div>
                        <strong>Ambiguitas Kritis Ditemukan:</strong>
                        <p>Belum ada spesifikasi gateway pembayaran, alur verifikasi gagal bayar, dan batas rate-limiting broadcast.</p>
                      </div>
                    </div>
                  </motion.div>
                )}

                {currentStep.visualKind === "question" && (
                  <motion.div
                    key="step-question"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.25 }}
                    className="artifact-card card-adaptive-question"
                  >
                    <div className="card-label">Pertanyaan Adaptif Terpilih:</div>
                    <h4 className="question-text">
                      Bagaimana metode konfirmasi pembayaran donasi yang diharapkan?
                    </h4>
                    <p className="question-sub">
                      Rasional: Menentukan integrasi webhook otomatis (Midtrans/Xendit) vs form upload manual bukti transfer.
                    </p>
                    <div className="question-choices">
                      <div className="choice-row is-recommended">
                        <CheckCircle2 size={15} className="choice-icon" aria-hidden="true" />
                        <div>
                          <strong>Webhook Payment Gateway Otomatis (Rekomendasi)</strong>
                          <span>Idempotent settlement, instan, zero human manual check</span>
                        </div>
                        <span className="choice-tag">Confirmed</span>
                      </div>
                      <div className="choice-row is-dimmed">
                        <span className="choice-radio" />
                        <div>
                          <strong>Upload Bukti Transfer Manual</strong>
                          <span>Butuh modul dashboard approval admin ekstra</span>
                        </div>
                        <span className="choice-tag tag-alt">Assumed</span>
                      </div>
                    </div>
                  </motion.div>
                )}

                {currentStep.visualKind === "blueprint" && (
                  <motion.div
                    key="step-blueprint"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.25 }}
                    className="artifact-card card-blueprint-tree"
                  >
                    <div className="card-label">Blueprint Terstruktur:</div>
                    <div className="bp-product-row">
                      <span className="bp-tag">Product</span>
                      <strong>Platform Donasi Komunitas</strong>
                    </div>

                    <div className="bp-modules-grid">
                      <div className="bp-module-card">
                        <div className="bp-module-head">
                          <GitBranch size={13} aria-hidden="true" />
                          <span>Module: Payment & Settlement</span>
                        </div>
                        <ul className="bp-feature-list">
                          <li>
                            <CheckCircle2 size={12} aria-hidden="true" />
                            <span>Webhook SHA-512 verification</span>
                          </li>
                          <li>
                            <CheckCircle2 size={12} aria-hidden="true" />
                            <span>Idempotent ledger credit</span>
                          </li>
                        </ul>
                      </div>

                      <div className="bp-module-card">
                        <div className="bp-module-head">
                          <GitBranch size={13} aria-hidden="true" />
                          <span>Module: WhatsApp Dispatcher</span>
                        </div>
                        <ul className="bp-feature-list">
                          <li>
                            <CheckCircle2 size={12} aria-hidden="true" />
                            <span>Kirim receipt PDF instan</span>
                          </li>
                          <li>
                            <CheckCircle2 size={12} aria-hidden="true" />
                            <span>Queue retry anti-blocking</span>
                          </li>
                        </ul>
                      </div>
                    </div>
                  </motion.div>
                )}

                {currentStep.visualKind === "pack" && (
                  <motion.div
                    key="step-pack"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.25 }}
                    className="artifact-card card-build-pack"
                  >
                    <div className="card-label">Build Pack Output:</div>
                    <div className="pack-tabs">
                      <span className="pack-tab is-active">
                        <FileCode2 size={13} aria-hidden="true" /> BUILD_PACK.md
                      </span>
                      <span className="pack-tab">
                        <Terminal size={13} aria-hidden="true" /> CLAUDE.md
                      </span>
                      <span className="pack-tab">
                        <Cpu size={13} aria-hidden="true" /> GEMINI.md
                      </span>
                    </div>
                    <pre className="pack-code-snippet">
                      <code>
                        <span className="pack-heading">## Phase 1: Payment & Webhook Settlement</span>{"\n"}
                        <span className="pack-task">- [ ] task(pay-01): Create webhook handler at /api/v1/webhooks/payment</span>{"\n"}
                        <span className="pack-task">- [ ] task(pay-02): Verify SHA-512 signature before processing</span>{"\n"}
                        <span className="pack-task">- [ ] task(pay-03): Transactional insert to usage_ledger with idempotent key</span>{"\n"}
                        <span className="pack-meta">Target: Codex / Claude Code / Gemini Antigravity</span>
                      </code>
                    </pre>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Viewport bottom actions */}
            <div className="artifact-frame-footer">
              <span>Traceability: Idea &rarr; Decision &rarr; Task</span>
              <a href="#hero-composer" className="interactive-text-link">
                Coba ide kamu <ArrowRight size={13} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
