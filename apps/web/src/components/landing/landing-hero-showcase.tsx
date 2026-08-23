import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  CircleDashed,
  FileCode2,
  GitBranch,
  HelpCircle,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { ClaudeIcon, GeminiIcon, OpenAIIcon } from "./ai-brand-icons";

export interface HeroPreset {
  id: string;
  label: string;
  idea: string;
  question: {
    gapTitle: string;
    prompt: string;
    reason: string;
    options: { id: string; label: string; state: "confirmed" | "assumed" }[];
    selectedId: string;
  };
  nodes: {
    title: string;
    type: "module" | "unresolved";
    state: "confirmed" | "assumed" | "unresolved";
    items: { label: string; state: "confirmed" | "assumed" | "unresolved" }[];
  }[];
  adapterPreview: {
    agent: string;
    file: string;
    agentKind: "claude" | "gemini" | "codex";
    snippet: string;
  };
}

export const HERO_PRESETS: HeroPreset[] = [
  {
    id: "pos",
    label: "Kasir Warung POS",
    idea: "Aplikasi kasir warung dengan transaksi kilat, QRIS otomatis, dan potong stok.",
    question: {
      gapTitle: "Metode Pembayaran & Hardware",
      prompt: "Bagaimana cara kasir mencetak struk transaksi pelanggan?",
      reason: "Menentukan apakah sistem butuh driver Web Bluetooth thermal atau cukup receipt digital via WA.",
      options: [
        { id: "wa_receipt", label: "Struk Digital via WhatsApp (Rekomendasi MVP)", state: "confirmed" },
        { id: "bt_printer", label: "Direct Bluetooth Thermal ESC/POS", state: "assumed" },
        { id: "no_receipt", label: "Tanpa Struk (Catat Buku Kas Saja)", state: "assumed" },
      ],
      selectedId: "wa_receipt",
    },
    nodes: [
      {
        title: "Checkout & Payment",
        type: "module",
        state: "confirmed",
        items: [
          { label: "Generate QRIS dinamis (Midtrans)", state: "confirmed" },
          { label: "Kirim invoice PDF via WhatsApp API", state: "confirmed" },
        ],
      },
      {
        title: "Manajemen Inventaris",
        type: "module",
        state: "confirmed",
        items: [
          { label: "Potong stok otomatis per item terjual", state: "confirmed" },
          { label: "Alert peringatan stok menipis", state: "confirmed" },
        ],
      },
      {
        title: "Hardware Struk Fisik",
        type: "unresolved",
        state: "unresolved",
        items: [
          { label: "Driver Bluetooth Thermal ESC/POS (Perlu Keputusan)", state: "unresolved" },
        ],
      },
    ],
    adapterPreview: {
      agent: "Claude Code",
      file: "CLAUDE.md",
      agentKind: "claude",
      snippet: `### Execution Order (Phase 1)
- [ ] Task 1.1: Order ledger & payment webhook handler
- [ ] Task 1.2: Idempotent QRIS settlement verification
- [ ] Task 1.3: WhatsApp receipt queue dispatcher
- [ ] Task 1.4: Realtime inventory stock decrement`,
    },
  },
  {
    id: "portal",
    label: "Portal Klien SaaS",
    idea: "Portal klien terisolasi untuk approval kontrak, invoice, dan upload dokumen.",
    question: {
      gapTitle: "Security & Multi-Tenancy",
      prompt: "Bagaimana batas isolasi data antar workspace klien ditegakkan?",
      reason: "Menentukan aturan arsitektur Row-Level Security (RLS) PostgreSQL dan middleware auth.",
      options: [
        { id: "rls_strict", label: "Strict Tenant Isolation via PostgreSQL RLS", state: "confirmed" },
        { id: "app_level", label: "Filter Query Application-Level", state: "assumed" },
      ],
      selectedId: "rls_strict",
    },
    nodes: [
      {
        title: "Tenant Isolation",
        type: "module",
        state: "confirmed",
        items: [
          { label: "Enforce tenant_id RLS policy di semua tabel", state: "confirmed" },
          { label: "Role permission (Owner, Reviewer, Viewer)", state: "confirmed" },
        ],
      },
      {
        title: "Approval Workflow",
        type: "module",
        state: "confirmed",
        items: [
          { label: "E-signature verification timestamp", state: "confirmed" },
          { label: "Audit log perubahan status dokumen", state: "confirmed" },
        ],
      },
      {
        title: "Notifikasi Klien",
        type: "unresolved",
        state: "unresolved",
        items: [
          { label: "Webhook relay vs Email dispatch (Perlu Keputusan)", state: "unresolved" },
        ],
      },
    ],
    adapterPreview: {
      agent: "OpenAI Codex",
      file: "AGENTS.md",
      agentKind: "codex",
      snippet: `## Security Invariants
- rule(auth): Enforce tenant RLS on \`public.contracts\`
- rule(sign): Cryptographic hash validation on e-sign
- rule(audit): Append-only immutability for audit_logs`,
    },
  },
  {
    id: "community",
    label: "Platform Komunitas",
    idea: "Platform kurasi bacaan dan diskusi buku dengan sistem reputasi kontributor.",
    question: {
      gapTitle: "Anti-Spam & Moderasi",
      prompt: "Bagaimana sistem reputasi memoderasi spam diskusi publik?",
      reason: "Menentukan kalkulasi skor keaktifan karma vs filter otomatis abuse.",
      options: [
        { id: "karma", label: "Skor Karma & Upvote Peer (Rekomendasi)", state: "confirmed" },
        { id: "mod_manual", label: "Moderasi Manual oleh Tim Admin", state: "assumed" },
      ],
      selectedId: "karma",
    },
    nodes: [
      {
        title: "Feed & Diskusi",
        type: "module",
        state: "confirmed",
        items: [
          { label: "Thread agregasi topik & kurasi artikel", state: "confirmed" },
          { label: "Anti-spam rate limiter per IP / User", state: "confirmed" },
        ],
      },
      {
        title: "Sistem Reputasi",
        type: "module",
        state: "confirmed",
        items: [
          { label: "Kalkulasi poin kontribusi terverifikasi", state: "confirmed" },
          { label: "Badge status kontributor ahli", state: "confirmed" },
        ],
      },
      {
        title: "Moderasi AI Toxicity",
        type: "unresolved",
        state: "unresolved",
        items: [
          { label: "Auto-hide komentar toksik via model (Perlu Keputusan)", state: "unresolved" },
        ],
      },
    ],
    adapterPreview: {
      agent: "Gemini Antigravity",
      file: "GEMINI.md",
      agentKind: "gemini",
      snippet: `## Core Directive & Principles
- Repository evidence outranks assumptions
- Enforce strict separation: Confirmed != Assumed != Unresolved
- Verified: Rate-limiting on feed API endpoints`,
    },
  },
];

interface LandingHeroShowcaseProps {
  onSelectPreset?: (idea: string) => void;
}

export function LandingHeroShowcase({ onSelectPreset }: LandingHeroShowcaseProps) {
  const [activePresetIndex, setActivePresetIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<"blueprint" | "question" | "adapter">("blueprint");
  const current = HERO_PRESETS[activePresetIndex];

  function handlePresetClick(index: number) {
    setActivePresetIndex(index);
    if (onSelectPreset) {
      onSelectPreset(HERO_PRESETS[index].idea);
    }
  }

  return (
    <div className="hero-workbench" aria-label="Contoh blueprint">
      {/* Workbench Header Chrome */}
      <div className="workbench-chrome">
        <div className="chrome-controls" aria-hidden="true">
          <span className="dot dot-coral" />
          <span className="dot dot-amber" />
          <span className="dot dot-mint" />
        </div>
        <div className="chrome-title">
          <span className="project-badge">{current.label}</span>
          <span className="chrome-status">
            <CircleDashed aria-hidden="true" size={13} className="spin-slow" />
            Live State
          </span>
        </div>
        <div className="chrome-tabs" role="tablist" aria-label="Mode Tampilan Preview">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "blueprint"}
            className={`tab-btn ${activeTab === "blueprint" ? "is-active" : ""}`}
            onClick={() => setActiveTab("blueprint")}
          >
            Blueprint
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "question"}
            className={`tab-btn ${activeTab === "question" ? "is-active" : ""}`}
            onClick={() => setActiveTab("question")}
          >
            Wawancara Adaptif
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "adapter"}
            className={`tab-btn ${activeTab === "adapter" ? "is-active" : ""}`}
            onClick={() => setActiveTab("adapter")}
          >
            Agent Output
          </button>
        </div>
      </div>

      {/* Preset Selector Pill Bar */}
      <div className="workbench-presets" aria-label="Coba preset contoh ide">
        <span className="preset-label">Contoh Ide:</span>
        <div className="preset-list">
          {HERO_PRESETS.map((preset, idx) => (
            <button
              key={preset.id}
              type="button"
              className={`preset-pill ${idx === activePresetIndex ? "is-active" : ""}`}
              onClick={() => handlePresetClick(idx)}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Stage Panel */}
      <div className="workbench-body">
        <AnimatePresence mode="wait">
          {activeTab === "blueprint" && (
            <motion.div
              key={`blueprint-${current.id}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="workbench-stage blueprint-stage"
            >
              {/* Product Root Card */}
              <div className="node-card product-node">
                <div className="node-meta">
                  <span className="node-tag">Product Intent</span>
                  <span className="decision-chip chip-confirmed">
                    <Check size={11} aria-hidden="true" /> Confirmed
                  </span>
                </div>
                <h4 className="node-title">{current.label}</h4>
                <p className="node-desc">{current.idea}</p>
              </div>

              {/* Module Branches */}
              <div className="tree-connector" aria-hidden="true">
                <div className="tree-line-v" />
                <div className="tree-line-h" />
              </div>

              <div className="module-grid">
                {current.nodes.map((node) => (
                  <div
                    key={node.title}
                    className={`node-card module-node ${node.type === "unresolved" ? "is-unresolved-node" : ""}`}
                  >
                    <div className="node-meta">
                      <span className={`node-tag ${node.type === "unresolved" ? "unresolved-tag" : "module-tag"}`}>
                        {node.type === "unresolved" ? (
                          <>
                            <AlertTriangle size={11} aria-hidden="true" /> Gap Detected
                          </>
                        ) : (
                          <>
                            <GitBranch size={11} aria-hidden="true" /> Module
                          </>
                        )}
                      </span>
                      <span className={`decision-chip chip-${node.state}`}>
                        {node.state === "confirmed" && <Check size={11} aria-hidden="true" />}
                        {node.state === "unresolved" && <HelpCircle size={11} aria-hidden="true" />}
                        {node.state}
                      </span>
                    </div>
                    <strong className="module-name">{node.title}</strong>
                    <ul className="feature-sublist">
                      {node.items.map((feat) => (
                        <li
                          key={feat.label}
                          className={feat.state === "unresolved" ? "feature-unresolved" : ""}
                        >
                          {feat.state === "confirmed" && (
                            <CheckCircle2 size={12} className="check-icon" aria-hidden="true" />
                          )}
                          {feat.state === "unresolved" && (
                            <AlertTriangle size={12} className="alert-icon" aria-hidden="true" />
                          )}
                          <span>{feat.label}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === "question" && (
            <motion.div
              key={`question-${current.id}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="workbench-stage question-stage"
            >
              <div className="question-banner">
                <span className="question-counter">
                  <Sparkles size={13} aria-hidden="true" /> Adaptive Grill Engine
                </span>
                <span className="gap-badge">
                  <AlertTriangle size={11} aria-hidden="true" /> {current.question.gapTitle}
                </span>
              </div>
              <h4 className="question-prompt">{current.question.prompt}</h4>
              <p className="question-reason">
                <strong>Kenapa ini penting:</strong> {current.question.reason}
              </p>

              <div className="option-list">
                {current.question.options.map((opt) => (
                  <div
                    key={opt.id}
                    className={`option-row ${opt.id === current.question.selectedId ? "is-selected" : ""}`}
                  >
                    <div className="option-indicator">
                      {opt.id === current.question.selectedId ? (
                        <Check size={13} aria-hidden="true" />
                      ) : (
                        <span className="circle-blank" />
                      )}
                    </div>
                    <span className="option-text">{opt.label}</span>
                    <span className={`decision-pill pill-${opt.state}`}>
                      {opt.state}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === "adapter" && (
            <motion.div
              key={`adapter-${current.id}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="workbench-stage adapter-stage"
            >
              <div className="adapter-terminal-header">
                <div className="terminal-agent-tag">
                  {current.adapterPreview.agentKind === "claude" && <ClaudeIcon size={14} />}
                  {current.adapterPreview.agentKind === "gemini" && <GeminiIcon size={14} />}
                  {current.adapterPreview.agentKind === "codex" && <OpenAIIcon size={14} />}
                  <span>{current.adapterPreview.agent}</span>
                </div>
                <span className="terminal-file">
                  <FileCode2 size={12} aria-hidden="true" /> {current.adapterPreview.file}
                </span>
              </div>
              <pre className="adapter-code">
                <code>
                  <span className="code-comment"># Generated deterministic Build Pack for {current.label}</span>{"\n"}
                  <span className="code-accent">{current.adapterPreview.snippet}</span>
                </code>
              </pre>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Workbench Footer Status */}
      <div className="workbench-footer">
        <span className="readiness-meter">
          <span className="readiness-fill" style={{ width: "88%" }} />
        </span>
        <span className="readiness-text">
          Kesiapan Arsitektur: <strong>88% (Siap Eksekusi Agent)</strong>
        </span>
      </div>
    </div>
  );
}
