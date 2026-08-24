import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";

export interface TerminalPreset {
  id: string;
  label: string;
  input: string;
  question: string;
  answer: string;
  files: string[];
  status: string;
}

export const TERMINAL_PRESETS: TerminalPreset[] = [
  {
    id: "pos",
    label: "Kasir Warung POS",
    input: "aplikasi kasir warung kopi dengan QRIS dinamis, stok otomatis, dan struk WhatsApp",
    question: "Hardware struk: butuh printer thermal Bluetooth atau cukup struk digital WA?",
    answer: "Struk digital WhatsApp + export PDF (tanpa hardware thermal tambahan)",
    files: [
      "build-pack/",
      "├─ PRODUCT_INTENT.md",
      "├─ MODULE_checkout-payment.md",
      "├─ MODULE_manajemen-inventaris.md",
      "└─ EXECUTION_PROMPT.md",
    ],
    status: "readiness: siap dikasih ke agent",
  },
  {
    id: "portal",
    label: "Portal Klien SaaS",
    input: "portal klien multi-tenant untuk approval kontrak invoice dan e-sign dokumen",
    question: "Isolasi tenant: strict Row-Level Security (RLS) atau app-level scope?",
    answer: "Strict PostgreSQL RLS isolation per tenant_id",
    files: [
      "build-pack/",
      "├─ PRODUCT_INTENT.md",
      "├─ MODULE_tenant-isolation-rls.md",
      "├─ MODULE_contract-approval.md",
      "└─ EXECUTION_PROMPT.md",
    ],
    status: "readiness: siap dikasih ke agent",
  },
  {
    id: "community",
    label: "Platform Komunitas",
    input: "platform kurasi buku dan diskusi artikel dengan sistem reputasi kontributor",
    question: "Moderasi spam: skor reputasi karma peer atau moderasi admin manual?",
    answer: "Skor karma peer-upvote dengan rate-limiter abuse",
    files: [
      "build-pack/",
      "├─ PRODUCT_INTENT.md",
      "├─ MODULE_feed-diskusi.md",
      "├─ MODULE_reputasi-karma.md",
      "└─ EXECUTION_PROMPT.md",
    ],
    status: "readiness: siap dikasih ke agent",
  },
];

interface LandingHeroShowcaseProps {
  onSelectPreset?: (idea: string) => void;
}

export function LandingHeroShowcase({ onSelectPreset }: LandingHeroShowcaseProps) {
  const [activePresetIndex, setActivePresetIndex] = useState(0);
  const shouldReduceMotion = useReducedMotion();
  const current = TERMINAL_PRESETS[activePresetIndex];

  function handleSelect(index: number) {
    setActivePresetIndex(index);
    if (onSelectPreset) {
      onSelectPreset(TERMINAL_PRESETS[index].input);
    }
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: shouldReduceMotion ? 0 : 0.08,
      },
    },
  };

  const lineVariants = {
    hidden: { opacity: shouldReduceMotion ? 1 : 0, y: shouldReduceMotion ? 0 : 4 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.2 } },
  };

  return (
    <div className="terminal-panel" aria-label="Contoh blueprint">
      {/* Terminal Window Header */}
      <div className="terminal-chrome">
        <div className="terminal-controls" aria-hidden="true">
          <span className="term-dot term-dot-close" />
          <span className="term-dot term-dot-min" />
          <span className="term-dot term-dot-max" />
        </div>
        <div className="terminal-title-bar">
          <span className="terminal-title">~/project-init - rangkai</span>
        </div>
        <div className="terminal-meta">
          <span className="terminal-tag">generator</span>
        </div>
      </div>

      {/* Preset Switcher (Tabless inline buttons) */}
      <div className="terminal-preset-bar" aria-label="Pilih contoh ide software">
        <span className="preset-label">ide contoh:</span>
        <div className="preset-chips">
          {TERMINAL_PRESETS.map((preset, idx) => (
            <button
              key={preset.id}
              type="button"
              className={`preset-chip ${idx === activePresetIndex ? "is-active" : ""}`}
              onClick={() => handleSelect(idx)}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Terminal Screen Body */}
      <div className="terminal-body" key={current.id}>
        <motion.div
          className="terminal-stream"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {/* Line 1: Raw user prompt */}
          <motion.div className="term-line term-input-line" variants={lineVariants}>
            <span className="term-prompt">&gt;</span>
            <span className="term-text term-input-text">{current.input}</span>
          </motion.div>

          {/* Line 2: Clarifying adaptive question */}
          <motion.div className="term-line term-question-line" variants={lineVariants}>
            <span className="term-question-mark">?</span>
            <span className="term-text term-question-text">{current.question}</span>
          </motion.div>

          {/* Line 3: Resolved decision answer */}
          <motion.div className="term-line term-answer-line" variants={lineVariants}>
            <span className="term-branch-char">↳</span>
            <span className="term-text term-answer-text">{current.answer}</span>
          </motion.div>

          {/* Line 4: Generating separator */}
          <motion.div className="term-line term-compile-line" variants={lineVariants}>
            <span className="term-dim">compiling build pack...</span>
          </motion.div>

          {/* Line 5: Output file tree */}
          <motion.div className="term-tree-block" variants={lineVariants}>
            {current.files.map((file, i) => (
              <div key={i} className={`term-tree-line ${i === 0 ? "tree-root" : "tree-leaf"}`}>
                {file}
              </div>
            ))}
          </motion.div>

          {/* Line 6: Final readiness status */}
          <motion.div className="term-line term-status-line" variants={lineVariants}>
            <span className="term-status-prefix">●</span>
            <span className="term-status-text">{current.status}</span>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
