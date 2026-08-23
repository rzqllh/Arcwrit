import { AnimatePresence, motion } from "motion/react";
import { Check, CheckCircle2, CircleDashed, GitBranch, Sparkles, Terminal } from "lucide-react";
import { useState } from "react";

export interface HeroPreset {
  id: string;
  label: string;
  idea: string;
  question: {
    prompt: string;
    reason: string;
    options: { id: string; label: string; state: "confirmed" | "assumed" }[];
    selectedId: string;
  };
  nodes: {
    title: string;
    type: "module" | "feature";
    state: "confirmed" | "assumed" | "unresolved";
    children?: string[];
  }[];
  adapterPreview: {
    agent: string;
    file: string;
    snippet: string;
  };
}

export const HERO_PRESETS: HeroPreset[] = [
  {
    id: "pos",
    label: "Kasir Warung POS",
    idea: "Aplikasi kasir warung dengan pencatatan transaksi cepat dan QRIS otomatis.",
    question: {
      prompt: "Bagaimana cara kasir memproses pembayaran non-tunai?",
      reason: "Menentukan integrasi gateway QRIS dinamis vs statis.",
      options: [
        { id: "qris_dyn", label: "QRIS Dinamis (Midtrans Snap)", state: "confirmed" },
        { id: "qris_static", label: "QRIS Statis Manual", state: "assumed" },
        { id: "cash_only", label: "Hanya Tunai", state: "assumed" },
      ],
      selectedId: "qris_dyn",
    },
    nodes: [
      {
        title: "Transaksi & Kasir",
        type: "module",
        state: "confirmed",
        children: ["Catat pesanan cepat", "Generate QRIS dinamis", "Cetak struk WhatsApp"],
      },
      {
        title: "Inventaris Barang",
        type: "module",
        state: "confirmed",
        children: ["Potong stok otomatis", "Alert stok menipis"],
      },
    ],
    adapterPreview: {
      agent: "Claude Code",
      file: "CLAUDE.md",
      snippet: "task(pos-01): implement dynamic QRIS checkout endpoint with idempotency",
    },
  },
  {
    id: "portal",
    label: "Portal Klien SaaS",
    idea: "Portal klien terisolasi untuk approval kontrak, invoice, dan upload dokumen.",
    question: {
      prompt: "Bagaimana hak akses klien antar workspace dibatasi?",
      reason: "Menentukan aturan isolasi multi-tenant pada level PostgreSQL RLS.",
      options: [
        { id: "rls_strict", label: "Strict Tenant Isolation (RLS)", state: "confirmed" },
        { id: "role_based", label: "Role-based Team Scopes", state: "assumed" },
      ],
      selectedId: "rls_strict",
    },
    nodes: [
      {
        title: "Workspace Tenant",
        type: "module",
        state: "confirmed",
        children: ["Multi-tenant RLS boundary", "Role & permission guard"],
      },
      {
        title: "Approval Workflow",
        type: "module",
        state: "confirmed",
        children: ["E-sign verification", "Audit trail timestamp"],
      },
    ],
    adapterPreview: {
      agent: "OpenAI Codex",
      file: "AGENTS.md",
      snippet: "rule(auth): enforce row-level security policy profiles_select_own on public.projects",
    },
  },
  {
    id: "community",
    label: "Platform Komunitas",
    idea: "Platform kurasi bacaan dan diskusi buku dengan reputasi kontributor.",
    question: {
      prompt: "Bagaimana sistem reputasi memoderasi diskusi publik?",
      reason: "Menentukan kalkulasi skor keaktifan dan filter spam otomatis.",
      options: [
        { id: "karma", label: "Skor Karma & Upvote Peer", state: "confirmed" },
        { id: "mod_only", label: "Approval Manual Moderator", state: "assumed" },
      ],
      selectedId: "karma",
    },
    nodes: [
      {
        title: "Feed Diskusi",
        type: "module",
        state: "confirmed",
        children: ["Thread agregasi topik", "Anti-spam abuse limit"],
      },
      {
        title: "Sistem Reputasi",
        type: "module",
        state: "confirmed",
        children: ["Kalkulasi poin kontribusi", "Badge verifikasi ahli"],
      },
    ],
    adapterPreview: {
      agent: "Gemini Antigravity",
      file: "GEMINI.md",
      snippet: "plan(feed): build reputation scoring service with rate limiting and audit ledger",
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
            Live Structured State
          </span>
        </div>
        <div className="chrome-tabs" role="tablist">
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
            Adaptive Question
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
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="workbench-stage blueprint-stage"
            >
              {/* Product Root Card */}
              <div className="node-card product-node">
                <div className="node-meta">
                  <span className="node-tag">Product</span>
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
                  <div key={node.title} className="node-card module-node">
                    <div className="node-meta">
                      <span className="node-tag module-tag">
                        <GitBranch size={12} aria-hidden="true" /> Module
                      </span>
                      <span className="decision-chip chip-confirmed">
                        <Check size={11} aria-hidden="true" /> Confirmed
                      </span>
                    </div>
                    <strong className="module-name">{node.title}</strong>
                    <ul className="feature-sublist">
                      {node.children?.map((feat) => (
                        <li key={feat}>
                          <CheckCircle2 size={12} className="check-icon" aria-hidden="true" />
                          <span>{feat}</span>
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
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="workbench-stage question-stage"
            >
              <div className="question-banner">
                <span className="question-counter">
                  <Sparkles size={13} aria-hidden="true" /> Adaptive Grill Engine
                </span>
                <span className="gap-badge">Resolving Ambiguity</span>
              </div>
              <h4 className="question-prompt">{current.question.prompt}</h4>
              <p className="question-reason">{current.question.reason}</p>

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
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="workbench-stage adapter-stage"
            >
              <div className="adapter-terminal-header">
                <Terminal size={14} aria-hidden="true" />
                <span className="terminal-agent">{current.adapterPreview.agent} Adapter</span>
                <span className="terminal-file">{current.adapterPreview.file}</span>
              </div>
              <pre className="adapter-code">
                <code>
                  <span className="code-comment"># Derived from canonical state: {current.label}</span>{"\n"}
                  <span className="code-accent">{current.adapterPreview.snippet}</span>{"\n"}
                  <span className="code-sub">acceptance_criteria:</span>{"\n"}
                  {"  - status code 200 with idempotent token\n"}
                  {"  - RLS isolation strictly prevents cross-tenant access"}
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
        <span className="readiness-text">Kesiapan Arsitektur: <strong>88% (Siap Bangun)</strong></span>
      </div>
    </div>
  );
}
