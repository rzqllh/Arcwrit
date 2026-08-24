import type {
  BlueprintNode,
  BlueprintPatchOp,
  PlanningSessionDetailResponse,
  Project,
  ReadinessScore,
  UnresolvedDecision,
} from "@rangkai/shared";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Cpu,
  Layers,
  Layout,
  ListTree,
  Loader2,
  Sparkles,
  Terminal,
  X,
} from "lucide-react";
import React, { useEffect, useMemo, useRef, useState } from "react";

import { BlueprintCanvas } from "../components/blueprint/blueprint-canvas";
import { BlueprintOutline } from "../components/blueprint/blueprint-outline";
import { NodeInspector } from "../components/blueprint/node-inspector";
import { QuestionCard } from "../components/builder/question-card";
import { ReadinessSummary } from "../components/builder/readiness-summary";
import type { ProjectApi } from "../lib/api";
import { navigate } from "../lib/navigation";
import type { PlanningSessionApi } from "../lib/planning-api";

export interface BuilderPageProps {
  projectId: string;
  api: ProjectApi;
  planningApi?: PlanningSessionApi | null;
}

const PLANNING_HUD_STEPS = [
  {
    title: "Membaca dan membedah ide software",
    desc: "Ekstraksi intent, problem statement, dan target pengguna",
  },
  {
    title: "Mengekstrak modul & entitas data",
    desc: "Identifikasi kapabilitas utama, database entities, dan arsitektur logic",
  },
  {
    title: "Menyusun kerangka Blueprint DAG",
    desc: "Membangun dependensi antar komponen dan graph relasi",
  },
  {
    title: "Merumuskan pertanyaan keputusan adaptif",
    desc: "Menghitung readiness score dan memprioritaskan keputusan kunci",
  },
];

interface PlanningEngineHUDProps {
  idea: string;
  projectSubtype?: string;
  onCancel?: () => void;
}

function PlanningEngineHUD({
  idea,
  projectSubtype,
  onCancel,
}: PlanningEngineHUDProps) {
  const [activeStep, setActiveStep] = useState(0);
  const [progress, setProgress] = useState(18);
  const [logs, setLogs] = useState<string[]>([
    `[INGEST] Ide awal diterima (${idea.length} karakter)`,
    `[ANALYZER] Memuat routing model AI untuk domain "${projectSubtype || "custom"}"...`,
  ]);

  useEffect(() => {
    const timer1 = setTimeout(() => {
      setActiveStep(1);
      setProgress(44);
      setLogs((prev) => [
        ...prev,
        "[DECOMPOSER] Mengurai modul fungsional & data boundary...",
      ]);
    }, 2400);

    const timer2 = setTimeout(() => {
      setActiveStep(2);
      setProgress(72);
      setLogs((prev) => [
        ...prev,
        "[DAG_ENGINE] Menyintesis node Blueprint & dependency tree...",
      ]);
    }, 5200);

    const timer3 = setTimeout(() => {
      setActiveStep(3);
      setProgress(91);
      setLogs((prev) => [
        ...prev,
        "[DECISION_GATE] Merumuskan pertanyaan keputusan pertama...",
      ]);
    }, 8400);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  }, []);

  return (
    <div className="planning-engine-hud" role="status" aria-live="polite">
      {/* Header */}
      <div className="hud-header">
        <div className="hud-icon-badge">
          <Cpu className="w-5 h-5 text-emerald-400 animate-pulse" />
        </div>
        <div className="hud-header-text">
          <div className="hud-title-row">
            <h3 className="hud-title">Menyusun Blueprint & Planning</h3>
            <span className="hud-badge">AI Engine Aktif</span>
          </div>
          <p className="hud-subtitle">
            Rangkai sedang mengurai ide kamu menjadi arsitektur software terstruktur.
          </p>
        </div>
      </div>

      {/* Progress Track */}
      <div className="hud-progress-section">
        <div className="hud-progress-labels">
          <span className="hud-progress-caption">Sintesis Blueprint Awal</span>
          <span className="hud-progress-percent">{progress}%</span>
        </div>
        <div className="hud-progress-bar">
          <div
            className="hud-progress-fill"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Step Sequence */}
      <div className="hud-steps">
        {PLANNING_HUD_STEPS.map((step, idx) => {
          const isDone = idx < activeStep;
          const isActive = idx === activeStep;
          return (
            <div
              key={step.title}
              className={`hud-step-item ${
                isDone ? "is-done" : isActive ? "is-active" : "is-pending"
              }`}
            >
              <div className="hud-step-indicator">
                {isDone ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : isActive ? (
                  <div className="hud-step-spinner" />
                ) : (
                  <div className="hud-step-dot" />
                )}
              </div>
              <div className="hud-step-info">
                <div className="hud-step-title">{step.title}</div>
                <div className="hud-step-desc">{step.desc}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Stream Terminal */}
      <div className="hud-terminal">
        <div className="hud-terminal-header">
          <Terminal className="w-3.5 h-3.5 text-zinc-400" />
          <span>Live Engine Stream</span>
          <div className="hud-pulse-dot" />
        </div>
        <div className="hud-terminal-body">
          {logs.map((log, i) => (
            <div key={i} className="hud-log-line">
              <span className="hud-log-prompt">&gt;</span>
              <span>{log}</span>
            </div>
          ))}
          <div className="hud-cursor-line">
            <span className="hud-log-prompt">&gt;</span>
            <span className="hud-terminal-cursor" />
          </div>
        </div>
      </div>

      {onCancel ? (
        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
          >
            Batal / Ubah Ide
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function BuilderPage({
  projectId,
  api,
  planningApi,
}: BuilderPageProps) {
  const [project, setProject] = useState<Project | null>(null);
  const [sessionDetail, setSessionDetail] =
    useState<PlanningSessionDetailResponse | null>(null);
  const [isLoadingProject, setIsLoadingProject] = useState(true);
  const [isLoadingSession, setIsLoadingSession] = useState(false);
  const [isStartingSession, setIsStartingSession] = useState(false);
  const [isSubmittingAnswer, setIsSubmittingAnswer] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const session = sessionDetail?.session ?? null;

  // Workspace View Controls
  const [activeMobileTab, setActiveMobileTab] = useState<"question" | "blueprint">("question");
  const [blueprintViewMode, setBlueprintViewMode] = useState<"canvas" | "outline">("canvas");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  // New session idea input
  const [startIdea, setStartIdea] = useState("");

  // Review Modal State
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [reviewData, setReviewData] = useState<{
    readiness: ReadinessScore;
    unresolved: UnresolvedDecision[];
    summary: string;
  } | null>(null);

  const apiRef = useRef(api);
  apiRef.current = api;
  const planningApiRef = useRef(planningApi);
  planningApiRef.current = planningApi;

  // Load project on mount
  useEffect(() => {
    let isCancelled = false;

    async function loadProject() {
      setIsLoadingProject(true);
      setError(null);

      try {
        const p = await apiRef.current.get(projectId);
        if (isCancelled) return;
        setProject(p);
        const storedIdea =
          localStorage.getItem(`rangkai_project_idea_${projectId}`) ||
          sessionStorage.getItem(`rangkai_project_idea_${projectId}`) ||
          "";
        if (storedIdea.trim()) {
          setStartIdea((prev) => (prev.trim() ? prev : storedIdea.trim()));
        } else if (p.name) {
          setStartIdea((prev) => (prev.trim() ? prev : p.name));
        }
      } catch (err: unknown) {
        if (isCancelled) return;
        setError(
          (err as { message?: string })?.message ||
            "Gagal memuat data project. Periksa koneksi Anda.",
        );
      } finally {
        if (!isCancelled) setIsLoadingProject(false);
      }
    }

    loadProject();

    return () => {
      isCancelled = true;
    };
  }, [projectId]);

  // Load or resume active session for this project
  const projectIdForSession = project?.id;
  useEffect(() => {
    if (!projectIdForSession || !planningApiRef.current) return;

    let isCancelled = false;
    const sessionKey = `rangkai_active_session_${projectIdForSession}`;
    const storedSessionId = localStorage.getItem(sessionKey);

    if (storedSessionId) {
      setIsLoadingSession(true);
      planningApiRef.current
        .getPlanningSession(storedSessionId)
        .then((sess) => {
          if (!isCancelled) {
            setSessionDetail(sess);
          }
        })
        .catch(() => {
          // If stored session invalid or expired, clear key
          localStorage.removeItem(sessionKey);
        })
        .finally(() => {
          if (!isCancelled) setIsLoadingSession(false);
        });
    }

    return () => {
      isCancelled = true;
    };
  }, [projectIdForSession]);

  // Start new adaptive planning session
  async function handleStartSession(e: React.FormEvent) {
    e.preventDefault();
    if (!planningApi || !project || !startIdea.trim() || isStartingSession) return;

    setIsStartingSession(true);
    setError(null);

    try {
      const newSession = await planningApi.createPlanningSession(
        project.id,
        startIdea.trim(),
      );
      setSessionDetail(newSession);
      localStorage.setItem(`rangkai_active_session_${project.id}`, newSession.session.id);
    } catch (err: unknown) {
      setError(
        (err as { message?: string })?.message ||
          "Gagal memulai sesi perencanaan adaptif.",
      );
    } finally {
      setIsStartingSession(false);
    }
  }

  // Submit answer to current question
  async function handleAnswerSubmit(input: {
    questionId: string;
    answer: Parameters<PlanningSessionApi["submitAnswer"]>[1]["answer"];
    decisionState: Parameters<PlanningSessionApi["submitAnswer"]>[1]["decisionState"];
  }) {
    if (!planningApi || !session || isSubmittingAnswer) return;

    setIsSubmittingAnswer(true);
    setError(null);

    try {
      const updatedSession = await planningApi.submitAnswer(session.id, input);
      setSessionDetail(updatedSession);
    } catch (err: unknown) {
      const message =
        (err as { message?: string })?.message ||
        "Gagal menyimpan jawaban. Draft Anda tersimpan, silakan coba lagi.";
      setError(message);
      throw err;
    } finally {
      setIsSubmittingAnswer(false);
    }
  }

  // Handle node save / confirm assumption via canonical patch API
  async function handleSaveNode(nodeId: string, updates: Partial<BlueprintNode>) {
    if (!planningApi || !project || !session) return;

    const op: BlueprintPatchOp = {
      op: "updateNode",
      nodeId,
      changes: {
        ...(updates.title ? { title: updates.title } : {}),
        ...(updates.description !== undefined ? { description: updates.description } : {}),
        ...(updates.priority ? { priority: updates.priority } : {}),
        ...(updates.decisionState ? { decisionState: updates.decisionState } : {}),
      },
    };

    try {
      const patchResult = await planningApi.applyBlueprintPatch(
        project.id,
        session.id,
        [op],
      );
      setSessionDetail((prev) =>
        prev
          ? {
              ...prev,
              session: {
                ...prev.session,
                currentBlueprint: patchResult.blueprint,
              },
            }
          : null,
      );
    } catch (err: unknown) {
      setError(
        (err as { message?: string })?.message ||
          "Gagal memperbarui node blueprint.",
      );
    }
  }

  // Handle review session trigger
  async function handleReviewTrigger() {
    if (!planningApi || !session || isReviewing) return;

    setIsReviewing(true);
    setError(null);

    try {
      const result = await planningApi.reviewPlanningSession(session.id);
      setReviewData(result);
      setIsReviewModalOpen(true);
    } catch (err: unknown) {
      setError(
        (err as { message?: string })?.message ||
          "Gagal memuat ringkasan review sesi perencanaan.",
      );
    } finally {
      setIsReviewing(false);
    }
  }

  const selectedNode = useMemo(() => {
    if (!session || !selectedNodeId) return null;
    return (
      session.currentBlueprint.nodes.find((n: BlueprintNode) => n.id === selectedNodeId) || null
    );
  }, [session, selectedNodeId]);

  if (isLoadingProject) {
    return (
      <main
        id="main-content"
        className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center p-6"
      >
        <div className="flex items-center gap-3 text-zinc-400">
          <Loader2 className="w-5 h-5 animate-spin text-emerald-400" />
          <span>Memuat workspace project...</span>
        </div>
      </main>
    );
  }

  if (!project) {
    return (
      <main
        id="main-content"
        className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center p-6"
      >
        <div className="max-w-md p-6 bg-zinc-900 border border-zinc-800 rounded-xl text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-rose-400 mx-auto" />
          <h1 className="text-lg font-bold text-zinc-100">Project Tidak Ditemukan</h1>
          <p className="text-xs text-zinc-400">
            {error || "Project yang Anda cari tidak tersedia atau sudah dihapus."}
          </p>
          <a
            href="/app"
            className="inline-flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-200 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Dashboard
          </a>
        </div>
      </main>
    );
  }

  return (
    <div
      data-theme="builder"
      className="builder-page-container flex flex-col h-full bg-zinc-950 text-zinc-100 font-sans"
    >
      {/* Top Header */}
      <header className="shrink-0 bg-zinc-900/90 backdrop-blur border-b border-zinc-800 px-4 py-3 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <a
            href="/app"
            className="p-1.5 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-lg transition-colors"
            aria-label="Kembali ke Dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
          </a>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-zinc-500 hidden sm:inline">Projects /</span>
              <h1 className="text-sm sm:text-base font-bold text-zinc-100 truncate">
                {project.name}
              </h1>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700 uppercase">
                {project.subtype.replace("_", " ")}
              </span>
              {session?.readiness.readyForGeneration ? (
                <span className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  Siap Generate
                </span>
              ) : null}
            </div>
          </div>
        </div>

        {/* Desktop View Switcher & Actions */}
        <div className="hidden lg:flex items-center gap-3">
          <div className="flex items-center bg-zinc-950 p-0.5 rounded-lg border border-zinc-800">
            <button
              type="button"
              onClick={() => setBlueprintViewMode("canvas")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                blueprintViewMode === "canvas"
                  ? "bg-zinc-800 text-zinc-100 shadow"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Layout className="w-3.5 h-3.5 text-emerald-400" />
              Blueprint Graph
            </button>
            <button
              type="button"
              onClick={() => setBlueprintViewMode("outline")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                blueprintViewMode === "outline"
                  ? "bg-zinc-800 text-zinc-100 shadow"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <ListTree className="w-3.5 h-3.5 text-violet-400" />
              Outline Pohon
            </button>
          </div>
        </div>

        {/* Mobile Tab Switcher */}
        <div className="flex lg:hidden items-center bg-zinc-950 p-0.5 rounded-lg border border-zinc-800">
          <button
            type="button"
            onClick={() => setActiveMobileTab("question")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              activeMobileTab === "question"
                ? "bg-zinc-800 text-zinc-100"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Pertanyaan
          </button>
          <button
            type="button"
            onClick={() => setActiveMobileTab("blueprint")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              activeMobileTab === "blueprint"
                ? "bg-zinc-800 text-zinc-100"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Blueprint
          </button>
        </div>
      </header>

      {/* Structured Error Alert Banner */}
      {error ? (
        <div
          role="alert"
          className="bg-rose-950/80 border-b border-rose-800/80 px-4 py-3 sm:px-6 text-xs text-rose-200 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0"
        >
          <div className="flex items-start gap-3 min-w-0">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-1 min-w-0">
              <p className="font-semibold text-rose-100">
                {error.includes("schema validation") || error.includes("Errors:")
                  ? "Kami sedang merapikan dan menyelaraskan perubahan struktur blueprint dari AI. Jawaban Anda tetap tersimpan aman."
                  : error}
              </p>
              {error.includes("Errors:") ? (
                <details className="text-[11px] text-rose-300/80 cursor-pointer">
                  <summary className="hover:text-rose-200">Lihat rincian teknis</summary>
                  <pre className="mt-1 p-2 bg-black/40 rounded border border-rose-900/50 text-[10px] font-mono whitespace-pre-wrap max-h-32 overflow-y-auto">
                    {error}
                  </pre>
                </details>
              ) : null}
            </div>
          </div>
          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
            {!session ? (
              <button
                type="button"
                onClick={(e) => void handleStartSession(e)}
                className="px-3 py-1.5 bg-rose-900/60 hover:bg-rose-800 border border-rose-700 text-rose-100 rounded-md font-semibold text-xs transition-colors cursor-pointer"
              >
                Coba Lagi
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setError(null)}
              className="p-1.5 text-rose-400 hover:text-rose-200 rounded hover:bg-rose-900/40 cursor-pointer"
              aria-label="Tutup pesan error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : null}

      {/* Main Workspace Body */}
      <div className="flex-1 flex flex-col p-4 sm:p-6 overflow-y-auto min-h-0">
        {isLoadingSession ? (
          <div className="flex-1 flex items-center justify-center p-12 text-zinc-400">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-400 mr-2" />
            <span>Memulihkan sesi perencanaan...</span>
          </div>
        ) : !session ? (
          /* Start Session Card */
          <div className="max-w-2xl mx-auto my-auto w-full p-6 sm:p-8 bg-zinc-900/90 border border-zinc-800/90 rounded-2xl shadow-2xl space-y-6 backdrop-blur-sm">
            {isStartingSession ? (
              <PlanningEngineHUD
                idea={startIdea}
                projectSubtype={project?.subtype}
                onCancel={() => setIsStartingSession(false)}
              />
            ) : (
              <>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-xl bg-emerald-950/60 border border-emerald-800/80 flex items-center justify-center text-emerald-400 shadow-sm">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-mono font-medium px-2.5 py-1 rounded-full bg-zinc-800 text-zinc-400 border border-zinc-700/60">
                      Domain: {project.subtype.replace("_", " ")}
                    </span>
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-zinc-100 tracking-tight">
                      Mulai Perencanaan Adaptif
                    </h2>
                    <p className="text-sm text-zinc-400 mt-1 leading-relaxed">
                      Rangkai akan menguraikan ide produk Anda menjadi kerangka Blueprint terstruktur dan memvalidasi keputusan arsitektur utama secara berurutan.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleStartSession} className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="builder-initial-idea-input"
                        className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider"
                      >
                        Jelaskan Ide atau Fitur Utama Produk
                      </label>
                      <span className="text-[11px] text-zinc-500 font-mono">
                        {startIdea.length} karakter
                      </span>
                    </div>
                    <textarea
                      id="builder-initial-idea-input"
                      rows={5}
                      required
                      value={startIdea}
                      onChange={(e) => setStartIdea(e.target.value)}
                      placeholder="Contoh: Aplikasi manajemen stok dan kasir POS untuk kedai kopi dengan sinkronisasi offline, multi-cabang, dan laporan laba rugi real-time..."
                      className="w-full px-4 py-3 bg-zinc-950/90 border border-zinc-700/80 rounded-xl text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all font-sans leading-relaxed resize-y"
                    />
                    <div className="flex items-center gap-2 mt-2 text-[11px] text-zinc-400 flex-wrap">
                      <span className="text-zinc-500">Sertakan detail:</span>
                      <span className="px-2 py-0.5 bg-zinc-800/80 rounded text-zinc-300 border border-zinc-700/50">🎯 Sasaran Pengguna</span>
                      <span className="px-2 py-0.5 bg-zinc-800/80 rounded text-zinc-300 border border-zinc-700/50">⚡ Alur Nilai Pertama</span>
                      <span className="px-2 py-0.5 bg-zinc-800/80 rounded text-zinc-300 border border-zinc-700/50">🔒 Batasan MVP</span>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={!startIdea.trim()}
                      className="w-full sm:w-auto px-6 py-3 bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 text-zinc-950 font-bold text-sm rounded-xl transition-all shadow-lg hover:shadow-emerald-500/20 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <span>Mulai Planning</span>
                      <Sparkles className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        ) : (
          /* Active Planning Dual Pane */
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[600px]">
            {/* Left Pane: Question Workspace & Readiness */}
            <div
              className={`lg:col-span-5 flex flex-col gap-6 ${
                activeMobileTab === "question" ? "block" : "hidden lg:flex"
              }`}
            >
              <QuestionCard
                question={session.currentQuestion}
                sessionId={session.id}
                isSubmitting={isSubmittingAnswer}
                onSubmit={handleAnswerSubmit}
                error={error}
              />

              <ReadinessSummary
                readiness={session.readiness}
                unresolvedDecisions={session.unresolvedDecisions}
                onReview={handleReviewTrigger}
                isReviewing={isReviewing}
              />
            </div>

            {/* Right Pane: Blueprint Workspace */}
            <div
              className={`lg:col-span-7 flex flex-col min-h-[500px] bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden relative shadow-xl ${
                activeMobileTab === "blueprint" ? "block" : "hidden lg:flex"
              }`}
            >
              {/* Mobile sub-toolbar for blueprint view mode */}
              <div className="flex lg:hidden items-center justify-between px-4 py-2 bg-zinc-950 border-b border-zinc-800">
                <span className="text-xs font-semibold text-zinc-400 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-emerald-400" />
                  Tampilan Blueprint
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setBlueprintViewMode("canvas")}
                    className={`px-2 py-1 text-[11px] rounded font-semibold ${
                      blueprintViewMode === "canvas"
                        ? "bg-zinc-800 text-zinc-100"
                        : "text-zinc-400"
                    }`}
                  >
                    Graph
                  </button>
                  <button
                    type="button"
                    onClick={() => setBlueprintViewMode("outline")}
                    className={`px-2 py-1 text-[11px] rounded font-semibold ${
                      blueprintViewMode === "outline"
                        ? "bg-zinc-800 text-zinc-100"
                        : "text-zinc-400"
                    }`}
                  >
                    Outline
                  </button>
                </div>
              </div>

              {/* Canvas or Tree Outline */}
              <div className="flex-1 relative w-full h-full min-h-[450px]">
                {blueprintViewMode === "canvas" ? (
                  <BlueprintCanvas
                    blueprint={session.currentBlueprint}
                    selectedNodeId={selectedNodeId}
                    onSelectNode={setSelectedNodeId}
                  />
                ) : (
                  <div className="p-4 overflow-y-auto max-h-[600px]">
                    <BlueprintOutline
                      nodes={session.currentBlueprint.nodes}
                      selectedNodeId={selectedNodeId}
                      onSelectNode={setSelectedNodeId}
                    />
                  </div>
                )}
              </div>

              {/* Node Inspector Drawer */}
              <NodeInspector
                node={selectedNode}
                isOpen={Boolean(selectedNode)}
                onClose={() => setSelectedNodeId(null)}
                onSaveNode={handleSaveNode}
              />
            </div>
          </div>
        )}
      </div>

      {/* Review Modal / Summary Dialog */}
      {isReviewModalOpen && reviewData ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-modal-title"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-950/80 border border-emerald-800 rounded-lg text-emerald-400">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h2
                    id="review-modal-title"
                    className="text-lg font-bold text-zinc-100"
                  >
                    Review Kesiapan Build Pack
                  </h2>
                  <span className="text-xs text-zinc-400">
                    Skor Kesiapan: {Math.round(reviewData.readiness.overall * 100)}%
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsReviewModalOpen(false)}
                className="p-1 text-zinc-400 hover:text-zinc-200 rounded-lg hover:bg-zinc-800"
                aria-label="Tutup dialog review"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* AI Summary */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
                Ringkasan Arsitektur
              </h3>
              <div className="p-4 bg-zinc-950 border border-zinc-800 rounded-xl text-xs sm:text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">
                {reviewData.summary}
              </div>
            </div>

            {/* Unresolved Decisions */}
            {reviewData.unresolved.length > 0 ? (
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
                  Keputusan Belum Selesai ({reviewData.unresolved.length})
                </h3>
                <ul className="space-y-2">
                  {reviewData.unresolved.map((item) => (
                    <li
                      key={item.id}
                      className="p-3 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-300"
                    >
                      <span className="font-semibold text-zinc-200 block">
                        {item.prompt}
                      </span>
                      {item.reason ? (
                        <span className="text-zinc-400 text-[11px] block mt-0.5">
                          {item.reason}
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="pt-4 border-t border-zinc-800 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={isFinalizing}
                onClick={() => setIsReviewModalOpen(false)}
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-zinc-200 text-xs font-bold rounded-lg transition-colors"
              >
                Tutup & Lanjutkan Edit
              </button>
              <button
                type="button"
                disabled={isFinalizing}
                onClick={async () => {
                  if (!planningApi || !session || isFinalizing) return;
                  setIsFinalizing(true);
                  try {
                    await planningApi.finalizePlanningSession(session.id);
                    navigate(`/app/project/${projectId}/pack`);
                  } catch (err: unknown) {
                    setIsFinalizing(false);
                    setError(
                      (err as { message?: string })?.message ||
                        "Gagal memfinalisasi Build Pack.",
                    );
                  }
                }}
                className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 text-xs font-bold rounded-lg transition-colors shadow-sm flex items-center gap-2"
              >
                {isFinalizing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Menyusun Build Pack...</span>
                  </>
                ) : (
                  <span>Generate Build Pack & Ekspor →</span>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
