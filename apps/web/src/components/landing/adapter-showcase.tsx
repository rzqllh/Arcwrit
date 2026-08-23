import { AnimatePresence, motion } from "motion/react";
import { Check, Copy, Cpu, FileCode, Shield, Sparkles } from "lucide-react";
import { useState } from "react";
import { ClaudeIcon, GeminiIcon, OpenAIIcon } from "./ai-brand-icons";

interface AdapterItem {
  id: "codex" | "gemini" | "claude";
  title: string;
  toolName: string;
  filename: string;
  icon: typeof ClaudeIcon;
  description: string;
  codeSnippet: string;
}

const ADAPTERS: AdapterItem[] = [
  {
    id: "claude",
    title: "Claude Code",
    toolName: "Anthropic Claude Code",
    filename: "CLAUDE.md",
    icon: ClaudeIcon,
    description:
      "Instruksi ringkas yang langsung ke poin: batas arsitektur, urutan task, dan test command. Claude tidak perlu menebak konteks proyek.",
    codeSnippet: `# CLAUDE.md — Rangkai Generated Build Pack
## Project: Kasir Kedai Warung (MVP)

### Build & Verification Commands
- \`pnpm typecheck\`: TypeScript contract validation
- \`pnpm test\`: Vitest unit & integration suites

### Architecture Rules
1. Row-Level Security (RLS) mandatory on all tenant tables.
2. Webhook endpoints must verify SHA-512 signature before state modification.
3. Use transactional idempotency on payment credit insertions.

### Execution Plan (Phase 1)
- [ ] Task 1.1: Database migration for \`orders\`, \`order_items\`, \`payments\`
- [ ] Task 1.2: Hono API endpoint at \`/api/v1/orders/checkout\` with Midtrans Snap
- [ ] Task 1.3: Integration test covering failure states & duplicate webhooks`,
  },
  {
    id: "gemini",
    title: "Gemini / Antigravity",
    toolName: "Google Antigravity & Gemini CLI",
    filename: "GEMINI.md",
    icon: GeminiIcon,
    description:
      "Memory dan aturan eksplisit—source of truth, batas confirmed vs assumed, dan verifikasi berbasis bukti objektif, bukan inferensi bebas.",
    codeSnippet: `# GEMINI.md — Project Memory & Agent Rules
# Source of truth: docs/MASTER_SPEC.md

## Core Directive
- Repository evidence outranks assumptions.
- Maintain strict separation: Confirmed != Assumed != Unresolved.
- Secrets must never enter logs or client responses.

## Active Phase: 1 (Core Foundation)
- Target Model: Gemini 2.5 Flash / Pro
- Security Boundary: AES-256-GCM BYOK encryption at rest
- Verification Gate: 100% green tests before commit`,
  },
  {
    id: "codex",
    title: "OpenAI Codex",
    toolName: "OpenAI Codex / Universal",
    filename: "AGENTS.md",
    icon: OpenAIIcon,
    description:
      "Dokumen referensi yang mendefinisikan aturan repo, convention, dan dependency graph—supaya Codex tahu apa yang perlu dikerjakan duluan.",
    codeSnippet: `# AGENTS.md — Coding Agent Configuration

## Repository Conventions
- Framework: React 19 + Hono on Cloudflare Workers
- Database: Supabase PostgreSQL with RLS
- Package Manager: pnpm monorepo (shared, design-tokens, web)

## Task Breakdown & Dependency Graph
1. Phase 1 Foundation -> depends_on: []
2. Phase 2 Payment -> depends_on: [Phase 1 Foundation]
3. Phase 3 Receipt Dispatch -> depends_on: [Phase 2 Payment]`,
  },
];

export function AdapterShowcase() {
  const [activeAdapterId, setActiveAdapterId] = useState<"codex" | "gemini" | "claude">("claude");
  const [copied, setCopied] = useState(false);

  const activeAdapter = ADAPTERS.find((a) => a.id === activeAdapterId) || ADAPTERS[0];

  function copySnippet() {
    navigator.clipboard.writeText(activeAdapter.codeSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <section className="adapter-showcase-section" aria-labelledby="adapter-section-title">
      <div className="adapter-container">
        {/* Section Heading */}
        <div className="section-head-center">
          <div className="section-eyebrow">
            <Sparkles size={13} aria-hidden="true" />
            <span>Multi-Agent Compatibility</span>
          </div>
          <h2 id="adapter-section-title" className="section-headline">
            Satu blueprint, tiga file instruksi siap pakai.
          </h2>
          <p className="section-subtext">
            Kamu tidak perlu nulis ulang konteks untuk setiap agent. Rangkai mengompilasi satu state yang sama jadi format yang agent-mu langsung pahami.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="adapter-nav-bar" role="tablist" aria-label="Pilih Target Coding Agent">
          {ADAPTERS.map((adapter) => {
            const Icon = adapter.icon;
            const isActive = adapter.id === activeAdapterId;
            return (
              <button
                key={adapter.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`adapter-tab-item ${isActive ? "is-active" : ""}`}
                onClick={() => setActiveAdapterId(adapter.id)}
              >
                {isActive && (
                  <motion.div
                    layoutId="active-adapter-pill"
                    className="adapter-tab-indicator"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                <span className="tab-label-content">
                  <Icon size={16} aria-hidden="true" />
                  <strong>{adapter.title}</strong>
                  <span className="tab-filename">({adapter.filename})</span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Adapter Display Frame */}
        <div className="adapter-display-frame">
          <div className="adapter-frame-top">
            <div className="adapter-meta-info">
              <span className="agent-badge">{activeAdapter.toolName}</span>
              <span className="file-pill">
                <FileCode size={12} aria-hidden="true" />
                {activeAdapter.filename}
              </span>
            </div>
            <button
              type="button"
              className="copy-btn"
              onClick={copySnippet}
              aria-label="Salin isi adapter"
            >
              {copied ? (
                <>
                  <Check size={13} aria-hidden="true" /> Tersalin!
                </>
              ) : (
                <>
                  <Copy size={13} aria-hidden="true" /> Salin Contoh
                </>
              )}
            </button>
          </div>

          <div className="adapter-frame-body">
            <div className="adapter-explanation-sidebar">
              <h4>Karakteristik Output:</h4>
              <p>{activeAdapter.description}</p>

              <div className="adapter-features">
                <div className="feature-item">
                  <Shield size={14} className="feature-icon" aria-hidden="true" />
                  <span>Deterministic & Validated against Zod Schema</span>
                </div>
                <div className="feature-item">
                  <Check size={14} className="feature-icon" aria-hidden="true" />
                  <span>Task Dependencies & Execution Order Terkunci</span>
                </div>
                <div className="feature-item">
                  <Cpu size={14} className="feature-icon" aria-hidden="true" />
                  <span>Format Asli (.md) Langsung di-load Agent</span>
                </div>
              </div>
            </div>

            <div className="adapter-code-view">
              <AnimatePresence mode="wait">
                <motion.pre
                  key={activeAdapter.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="code-block"
                >
                  <code>{activeAdapter.codeSnippet}</code>
                </motion.pre>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
