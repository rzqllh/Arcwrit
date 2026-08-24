import { useEffect, useRef, useState } from "react";
import { Project, RevisionDiff } from "@rangkai/shared";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Database,
  FileText,
  HelpCircle,
  History,
  Layers,
  Lightbulb,
  ListTodo,
  Sparkles,
  Target,
  Users,
  X,
  Zap,
} from "lucide-react";
import { ProjectApi, ProjectPackResponse, RevisionItem } from "../lib/api";
import { navigate } from "../lib/navigation";
import { PlanningSessionApi } from "../lib/planning-api";

interface PackPageProps {
  projectId: string;
  api: ProjectApi;
  planningApi?: PlanningSessionApi | null;
}

function formatTopicName(topic: string): string {
  if (!topic) return "General";
  return topic
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatDecisionValue(val: unknown): string {
  if (val === null || val === undefined) return "Belum diselesaikan";

  if (typeof val === "string") {
    const trimmed = val.trim();
    if (trimmed.startsWith("{") && (trimmed.includes("selectedOptionIds") || trimmed.includes("customText"))) {
      try {
        const parsed = JSON.parse(trimmed);
        return formatDecisionValue(parsed);
      } catch {
        return trimmed;
      }
    }
    return trimmed;
  }

  if (typeof val === "object") {
    const obj = val as { selectedOptionIds?: string[]; customText?: string | null };
    const parts: string[] = [];

    if (obj.selectedOptionIds && Array.isArray(obj.selectedOptionIds) && obj.selectedOptionIds.length > 0) {
      parts.push(
        obj.selectedOptionIds
          .map((id) => id.replace(/^opt-/, "Opsi "))
          .join(", "),
      );
    }

    if (obj.customText && typeof obj.customText === "string" && obj.customText.trim()) {
      parts.push(`Kustom: "${obj.customText.trim()}"`);
    }

    if (parts.length > 0) {
      return parts.join(" • ");
    }

    return JSON.stringify(val);
  }

  return String(val);
}

export function PackPage({ projectId, api }: PackPageProps) {
  const [project, setProject] = useState<Project | null>(null);
  const [packData, setPackData] = useState<ProjectPackResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<
    "brief" | "decisions" | "stack" | "dataModel" | "delivery" | "revisions" | "pro"
  >("brief");
  const [revisions, setRevisions] = useState<RevisionItem[]>([]);
  const [isUserPro, setIsUserPro] = useState(false);
  const [selectedDiffRevId, setSelectedDiffRevId] = useState<string | null>(null);
  const [diffData, setDiffData] = useState<RevisionDiff | null>(null);
  const [diffLoading, setDiffLoading] = useState(false);
  const [restoring, setRestoring] = useState(false);

  const apiRef = useRef(api);
  apiRef.current = api;

  useEffect(() => {
    let mounted = true;

    async function load() {
      try {
        setLoading(true);
        setError(null);

        const p = await apiRef.current.get(projectId);
        if (!mounted) return;
        setProject(p);

        try {
          const packRes = await apiRef.current.getPack(projectId);
          if (mounted) {
            setPackData(packRes);
          }
        } catch {
          if (mounted) {
            setPackData(null);
          }
        }

        try {
          const revRes = await apiRef.current.listRevisions(projectId);
          if (mounted) {
            setIsUserPro(revRes.isPro);
            setRevisions(revRes.revisions);
          }
        } catch {
          // ignore error for optional revision metadata
        }
      } catch (err: unknown) {
        if (mounted) {
          setError(
            err instanceof Error
              ? err.message
              : "Gagal memuat data Build Pack project.",
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      mounted = false;
    };
  }, [projectId]);

  const handleSelectDiff = async (revId: string) => {
    try {
      setSelectedDiffRevId(revId);
      setDiffLoading(true);
      const res = await api.getRevisionDiff(projectId, revId);
      setDiffData(res.diff);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat perbandingan diff.");
    } finally {
      setDiffLoading(false);
    }
  };

  const handleRestore = async (revId: string) => {
    if (!window.confirm("Pulihkan versi ini sebagai revisi aktif project?")) return;
    try {
      setRestoring(true);
      await api.restoreRevision(projectId, revId);
      const freshPack = await api.getPack(projectId);
      setPackData(freshPack);
      const revRes = await api.listRevisions(projectId);
      setRevisions(revRes.revisions);
      setSelectedDiffRevId(null);
      setDiffData(null);
      alert("Versi berhasil dipulihkan!");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Gagal memulihkan versi.");
    } finally {
      setRestoring(false);
    }
  };

  if (loading) {
    return (
      <main id="main-content" className="p-8 max-w-6xl mx-auto space-y-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-zinc-800/80 rounded w-1/3" />
          <div className="h-4 bg-zinc-800/60 rounded w-1/2" />
          <div className="h-12 bg-zinc-800/40 rounded-xl" />
          <div className="h-72 bg-zinc-900 border border-zinc-800 rounded-2xl" />
        </div>
      </main>
    );
  }

  if (error || !project) {
    return (
      <main id="main-content" className="p-8 max-w-5xl mx-auto">
        <div className="p-6 bg-red-950/40 border border-red-800/60 rounded-2xl text-red-200 space-y-3 shadow-lg">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-red-400" />
            <h2 className="text-lg font-bold">Terjadi Gangguan</h2>
          </div>
          <p className="text-sm text-red-300/90">{error || "Project tidak ditemukan."}</p>
          <button
            type="button"
            onClick={() => navigate("/app")}
            className="mt-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-xs font-semibold text-zinc-100 transition-colors"
          >
            Kembali ke Dashboard
          </button>
        </div>
      </main>
    );
  }

  if (!packData) {
    return (
      <main id="main-content" className="p-8 max-w-4xl mx-auto">
        <div className="p-10 bg-zinc-900 border border-zinc-800 rounded-2xl text-center space-y-4 shadow-xl">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto text-emerald-400">
            <FileText className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-zinc-100">
            Build Pack Belum Tersedia
          </h2>
          <p className="text-sm text-zinc-400 max-w-md mx-auto leading-relaxed">
            Project ini belum menyelesaikan sesi adaptive planning atau belum melakukan finalisasi Build Pack.
          </p>
          <button
            type="button"
            onClick={() => navigate(`/app/project/${projectId}/builder`)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold rounded-xl transition-all shadow-md hover:shadow-emerald-500/20"
          >
            <span>Buka Adaptive Builder</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </main>
    );
  }

  const { pack, revisionNumber } = packData;
  const isPro = pack.meta.packLevel === "pro";

  return (
    <main id="main-content" className="p-6 md:p-8 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-800/80">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-100">
              {project.name}
            </h1>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                isPro
                  ? "bg-amber-500/10 text-amber-400 border border-amber-500/30"
                  : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
              }`}
            >
              {isPro ? "Pro Build Pack" : "Basic Build Pack"}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-zinc-800/90 text-zinc-300 border border-zinc-700/50">
              Rev #{revisionNumber}
            </span>
          </div>
          <p className="text-xs text-zinc-400 leading-relaxed max-w-2xl">
            Kompilasi kanonikal artefak arsitektur, spesifikasi produk, dan rencana tugas pengembang.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate(`/app/project/${projectId}/builder`)}
            className="px-4 py-2 bg-zinc-800/80 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold rounded-xl transition-colors border border-zinc-700/60 shadow-sm"
          >
            Edit Blueprint
          </button>
          <button
            type="button"
            onClick={() => navigate(`/app/project/${projectId}/export`)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold rounded-xl transition-all shadow-md hover:shadow-emerald-500/20"
          >
            <span>Ekspor & Adaptor</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 border-b border-zinc-800/80 pb-2 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setActiveTab("brief")}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === "brief"
              ? "bg-zinc-800 text-zinc-100 shadow-sm border border-zinc-700/60"
              : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40"
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>1. Ringkasan Produk</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("decisions")}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === "decisions"
              ? "bg-zinc-800 text-zinc-100 shadow-sm border border-zinc-700/60"
              : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40"
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          <span>2. Keputusan ({pack.decisionRegister.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("stack")}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === "stack"
              ? "bg-zinc-800 text-zinc-100 shadow-sm border border-zinc-700/60"
              : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40"
          }`}
        >
          <Layers className="w-3.5 h-3.5 text-cyan-400" />
          <span>3. Tech Stack ({pack.recommendedStack.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("dataModel")}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === "dataModel"
              ? "bg-zinc-800 text-zinc-100 shadow-sm border border-zinc-700/60"
              : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40"
          }`}
        >
          <Database className="w-3.5 h-3.5 text-purple-400" />
          <span>4. Data Model ({pack.dataModel.entities.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("delivery")}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === "delivery"
              ? "bg-zinc-800 text-zinc-100 shadow-sm border border-zinc-700/60"
              : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40"
          }`}
        >
          <ListTodo className="w-3.5 h-3.5 text-amber-400" />
          <span>5. Rencana Tugas ({pack.delivery.tasks.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("revisions")}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === "revisions"
              ? "bg-zinc-800 text-zinc-100 shadow-sm border border-zinc-700/60"
              : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40"
          }`}
        >
          <History className="w-3.5 h-3.5 text-blue-400" />
          <span>6. Riwayat Versi ({revisions.length || 1})</span>
        </button>
        {!isPro && (
          <button
            type="button"
            onClick={() => setActiveTab("pro")}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              activeTab === "pro"
                ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm"
                : "text-amber-400/80 hover:text-amber-300 hover:bg-amber-500/10"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Pro Preview</span>
          </button>
        )}
      </div>

      {/* Tab Contents */}
      <div className="space-y-6">
        {/* TAB 1: BRIEF & SCOPE */}
        {activeTab === "brief" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-5 bg-zinc-900/90 border border-zinc-800/90 rounded-2xl space-y-2 shadow-sm">
                <div className="flex items-center gap-2 text-zinc-400">
                  <Target className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Problem Statement
                  </span>
                </div>
                <p className="text-sm text-zinc-200 leading-relaxed">
                  {pack.brief.problem}
                </p>
              </div>

              <div className="p-5 bg-zinc-900/90 border border-zinc-800/90 rounded-2xl space-y-2 shadow-sm">
                <div className="flex items-center gap-2 text-zinc-400">
                  <Users className="w-4 h-4 text-blue-400" />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Target Pengguna
                  </span>
                </div>
                <p className="text-sm text-zinc-200 leading-relaxed">
                  {pack.brief.targetUser}
                </p>
              </div>

              <div className="p-5 bg-zinc-900/90 border border-zinc-800/90 rounded-2xl space-y-2 shadow-sm">
                <div className="flex items-center gap-2 text-zinc-400">
                  <Lightbulb className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Solusi yang Diajukan
                  </span>
                </div>
                <p className="text-sm text-zinc-200 leading-relaxed">
                  {pack.brief.proposedSolution}
                </p>
              </div>

              <div className="p-5 bg-gradient-to-br from-emerald-950/20 to-zinc-900 border border-emerald-500/20 rounded-2xl space-y-2 shadow-sm">
                <div className="flex items-center gap-2 text-emerald-400">
                  <Zap className="w-4 h-4" />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    First Success Action
                  </span>
                </div>
                <p className="text-sm text-emerald-100 font-medium leading-relaxed">
                  {pack.brief.firstSuccessAction}
                </p>
              </div>
            </div>

            {/* Scope Boundary Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-5 bg-zinc-900/90 border border-zinc-800/90 rounded-2xl space-y-3 shadow-sm">
                <div className="flex items-center gap-2 text-emerald-400">
                  <Check className="w-4 h-4" />
                  <h4 className="text-xs font-bold uppercase tracking-wider">
                    In Scope (Fokus MVP)
                  </h4>
                </div>
                <ul className="space-y-2">
                  {pack.scope.inScope.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs text-zinc-300 leading-relaxed"
                    >
                      <span className="text-emerald-500 font-bold shrink-0 mt-0.5">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-5 bg-zinc-900/90 border border-zinc-800/90 rounded-2xl space-y-3 shadow-sm">
                <div className="flex items-center gap-2 text-zinc-400">
                  <X className="w-4 h-4 text-zinc-500" />
                  <h4 className="text-xs font-bold uppercase tracking-wider">
                    Out of Scope (Ditunda / Future)
                  </h4>
                </div>
                <ul className="space-y-2">
                  {pack.scope.outOfScope.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs text-zinc-400 leading-relaxed"
                    >
                      <span className="text-zinc-600 font-bold shrink-0 mt-0.5">✕</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: DECISIONS & ASSUMPTIONS */}
        {activeTab === "decisions" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-zinc-100">
                  Decision & Assumption Register
                </h3>
                <p className="text-xs text-zinc-400">
                  Keputusan arsitektur dan asumsi produk yang disepakati selama sesi perencanaan.
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-zinc-800 text-zinc-300 border border-zinc-700/50">
                Total: {pack.decisionRegister.length} Keputusan
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {pack.decisionRegister.map((dec) => {
                const formattedVal =
                  "selectedValue" in dec
                    ? formatDecisionValue(dec.selectedValue)
                    : "Belum ditentukan";

                return (
                  <div
                    key={dec.id}
                    className="p-4 bg-zinc-900 border border-zinc-800/90 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-zinc-700/70 transition-colors shadow-sm"
                  >
                    <div className="space-y-1.5 max-w-3xl">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-md bg-zinc-800 text-zinc-300 border border-zinc-700/40">
                          {formatTopicName(dec.topic)}
                        </span>
                        <span className="text-[10px] font-mono text-zinc-500">
                          {dec.id}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-zinc-100 leading-snug">
                        {formattedVal}
                      </p>
                    </div>

                    <div className="shrink-0">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider border ${
                          dec.state === "confirmed"
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                            : dec.state === "assumed"
                            ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
                            : "bg-red-500/10 text-red-400 border-red-500/30"
                        }`}
                      >
                        {dec.state === "confirmed" && <Check className="w-3 h-3" />}
                        {dec.state === "assumed" && <HelpCircle className="w-3 h-3" />}
                        <span>{dec.state}</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Unresolved items section */}
            {pack.unresolved && pack.unresolved.length > 0 && (
              <div className="mt-6 p-5 bg-amber-950/20 border border-amber-800/40 rounded-2xl space-y-3">
                <div className="flex items-center gap-2 text-amber-400">
                  <AlertCircle className="w-4 h-4" />
                  <h4 className="text-xs font-bold uppercase tracking-wider">
                    Keputusan Tertunda / Butuh Klarifikasi ({pack.unresolved.length})
                  </h4>
                </div>
                <div className="space-y-2">
                  {pack.unresolved.map((unres) => (
                    <div
                      key={unres.id}
                      className="p-3 bg-zinc-950/60 border border-zinc-800/80 rounded-xl flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-zinc-200">
                          {formatTopicName(unres.topic)}:
                        </span>{" "}
                        <span className="text-zinc-400">{unres.reason}</span>
                      </div>
                      <span className="font-mono text-[10px] text-zinc-500 shrink-0">
                        {unres.id}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: TECH STACK */}
        {activeTab === "stack" && (
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-bold text-zinc-100">
                Recommended Technology Stack
              </h3>
              <p className="text-xs text-zinc-400">
                Pilihan dependensi dan arsitektur yang dikurasi sesuai batas kemampuan MVP produk.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pack.recommendedStack.map((stack) => (
                <div
                  key={stack.id}
                  className="p-5 bg-zinc-900 border border-zinc-800/90 rounded-2xl space-y-3 hover:border-zinc-700/70 transition-colors shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
                        {stack.id}
                      </span>
                      <h4 className="text-base font-bold text-zinc-100">
                        {stack.technology}
                      </h4>
                    </div>
                    <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      Standard
                    </span>
                  </div>

                  <p className="text-xs text-zinc-300 font-medium leading-relaxed">
                    {stack.purpose}
                  </p>

                  <div className="p-3 bg-zinc-950/60 border border-zinc-800/60 rounded-xl text-xs text-zinc-400 leading-relaxed">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block mb-1">
                      Alasan Arsitektur
                    </span>
                    {stack.rationale}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: DATA MODEL */}
        {activeTab === "dataModel" && (
          <div className="space-y-6">
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-zinc-100">Entities ({pack.dataModel.entities.length})</h3>
                <p className="text-xs text-zinc-400">
                  Definisi model data inti yang digunakan dalam aplikasi.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {pack.dataModel.entities.map((entity, idx) => (
                  <div
                    key={idx}
                    className="p-5 bg-zinc-900 border border-zinc-800/90 rounded-2xl space-y-2 hover:border-zinc-700/70 transition-colors shadow-sm"
                  >
                    <div className="flex items-center gap-2">
                      <Database className="w-4 h-4 text-purple-400" />
                      <h4 className="text-sm font-bold text-purple-300">
                        {entity.name}
                      </h4>
                    </div>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      {entity.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {pack.dataModel.relationships.length > 0 && (
              <div className="space-y-3 pt-2">
                <h3 className="text-sm font-bold text-zinc-100">Relationships ({pack.dataModel.relationships.length})</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {pack.dataModel.relationships.map((rel) => (
                    <div
                      key={rel.id}
                      className="flex items-center justify-between p-3.5 bg-zinc-900 border border-zinc-800/80 rounded-xl text-xs"
                    >
                      <span className="text-zinc-200 font-mono font-medium">
                        {rel.fromEntity} <span className="text-purple-400 font-bold">→</span> {rel.toEntity}
                      </span>
                      <span className="text-[10px] uppercase font-bold text-zinc-400 bg-zinc-800 px-2 py-0.5 rounded-md border border-zinc-700/40">
                        {rel.type.replace(/_/g, " ")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: DELIVERY TASKS */}
        {activeTab === "delivery" && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-bold text-zinc-100">
                Delivery Tasks & Acceptance Criteria
              </h3>
              <p className="text-xs text-zinc-400">
                Rincian pekerjaan pengembang yang diturunkan langsung dari node blueprint terkonfirmasi.
              </p>
            </div>

            {pack.delivery.phases.map((phase) => (
              <div
                key={phase.id}
                className="p-6 bg-zinc-900 border border-zinc-800/90 rounded-2xl space-y-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-800/80">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-bold uppercase px-2.5 py-0.5 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20">
                      {phase.name}
                    </span>
                    <span className="text-xs text-zinc-400">{phase.description}</span>
                  </div>
                  <span className="text-xs font-mono text-zinc-500">
                    {pack.delivery.tasks.filter((t) => t.phaseId === phase.id).length} Tugas
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {pack.delivery.tasks
                    .filter((t) => t.phaseId === phase.id)
                    .map((task) => (
                      <div
                        key={task.id}
                        className="p-4 bg-zinc-950/70 border border-zinc-800/80 rounded-xl space-y-2.5 hover:border-zinc-700/60 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-zinc-100">
                            {task.title}
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-zinc-700/40">
                            {task.id}
                          </span>
                        </div>
                        {task.description && (
                          <p className="text-xs text-zinc-400 leading-relaxed">
                            {task.description}
                          </p>
                        )}
                        <div className="space-y-1.5 pt-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">
                            Acceptance Criteria
                          </span>
                          {task.acceptanceCriteria.map((ac) => (
                            <div
                              key={ac.id}
                              className="flex items-start gap-2 text-xs text-zinc-300 leading-relaxed"
                            >
                              <span className="text-emerald-400 font-bold shrink-0 mt-0.5">✓</span>
                              <span>{ac.statement}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 6: REVISION HISTORY */}
        {activeTab === "revisions" && (
          <div className="space-y-6">
            {!isUserPro && (
              <div className="p-4 bg-gradient-to-r from-amber-950/30 to-zinc-900 border border-amber-800/40 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
                <p className="text-xs text-amber-200 leading-relaxed">
                  ⚡ Tingkatkan ke <strong>Rangkai Pro</strong> untuk melihat riwayat versi lengkap, visualisasi diff arsitektur, dan memulihkan versi sebelumnya kapan saja.
                </p>
                <button
                  type="button"
                  onClick={() => navigate("/app/billing")}
                  className="px-4 py-1.5 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs rounded-xl whitespace-nowrap transition-colors shadow-sm"
                >
                  Upgrade ke Pro
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Revision List */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Daftar Revisi ({revisions.length || 1})
                </h3>
                <div className="space-y-2">
                  {(revisions.length > 0
                    ? revisions
                    : [
                        {
                          id: packData.revisionId,
                          revisionNumber: packData.revisionNumber,
                          source: "generation",
                          changeSummary: {},
                          parentRevisionId: null,
                          createdAt: new Date().toISOString(),
                        },
                      ]
                  ).map((r) => (
                    <div
                      key={r.id}
                      className={`p-4 rounded-2xl border transition-colors ${
                        selectedDiffRevId === r.id
                          ? "bg-emerald-950/30 border-emerald-500/60 text-emerald-200 shadow-sm"
                          : "bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-700"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-mono font-bold text-xs text-zinc-100">
                          Revisi #{r.revisionNumber}
                        </span>
                        <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-md bg-zinc-800 text-zinc-400 border border-zinc-700/40">
                          {r.source}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mb-3">
                        {new Date(r.createdAt).toLocaleString("id-ID")}
                      </p>

                      {isUserPro && (
                        <div className="flex items-center gap-2 pt-2 border-t border-zinc-800/80">
                          <button
                            type="button"
                            onClick={() => handleSelectDiff(r.id)}
                            className="px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium rounded-lg transition-colors"
                          >
                            Lihat Diff
                          </button>
                          {r.id !== packData.revisionId && (
                            <button
                              type="button"
                              onClick={() => handleRestore(r.id)}
                              disabled={restoring}
                              className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold rounded-lg transition-colors"
                            >
                              Restore
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Diff Viewer */}
              <div className="md:col-span-2 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Perbandingan Perubahan (Diff)
                </h3>

                {diffLoading ? (
                  <div className="p-8 bg-zinc-900 border border-zinc-800 rounded-2xl text-center text-zinc-400 text-xs animate-pulse">
                    Menghitung diff arsitektur...
                  </div>
                ) : diffData ? (
                  <div className="p-6 bg-zinc-900 border border-zinc-800 rounded-2xl space-y-4 shadow-sm">
                    <div className="space-y-1">
                      <span className="text-xs font-bold text-emerald-400">
                        Ringkasan Perubahan
                      </span>
                      <p className="text-xs text-zinc-200 font-medium">{diffData.summary}</p>
                    </div>

                    {diffData.addedNodes.length > 0 && (
                      <div className="space-y-1">
                        <span className="text-xs font-bold text-emerald-400">
                          + Node Blueprint Ditambahkan ({diffData.addedNodes.length})
                        </span>
                        <ul className="text-xs text-zinc-300 list-disc list-inside space-y-0.5">
                          {diffData.addedNodes.map((n, i) => (
                            <li key={i}>{n}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {diffData.removedNodes.length > 0 && (
                      <div className="space-y-1">
                        <span className="text-xs font-bold text-red-400">
                          - Node Blueprint Dihapus ({diffData.removedNodes.length})
                        </span>
                        <ul className="text-xs text-zinc-300 list-disc list-inside space-y-0.5">
                          {diffData.removedNodes.map((n, i) => (
                            <li key={i}>{n}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {diffData.addedTasks.length > 0 && (
                      <div className="space-y-1">
                        <span className="text-xs font-bold text-emerald-400">
                          + Tugas Delivery Baru ({diffData.addedTasks.length})
                        </span>
                        <ul className="text-xs text-zinc-300 list-disc list-inside space-y-0.5">
                          {diffData.addedTasks.map((t, i) => (
                            <li key={i}>{t}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-8 bg-zinc-900 border border-zinc-800 rounded-2xl text-center text-zinc-500 text-xs">
                    Pilih salah satu revisi di samping untuk melihat rincian perubahan arsitektur.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 7: PRO PREVIEW */}
        {activeTab === "pro" && !isPro && (
          <div className="p-8 bg-gradient-to-br from-amber-950/30 via-zinc-900 to-zinc-950 border border-amber-500/30 rounded-2xl space-y-6 text-zinc-200 shadow-xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-amber-300">
                  Upgrade ke Rangkai Pro untuk Spesifikasi Mendalam
                </h3>
                <p className="text-xs text-zinc-400">
                  Dapatkan spesifikasi arsitektur kelas enterprise yang siap dieksekusi oleh agent AI coding tanpa ambigu.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 bg-zinc-950/70 border border-zinc-800/80 rounded-xl space-y-1.5">
                <h4 className="text-xs font-bold text-amber-400">Detailed PRD & Glossary</h4>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Dokumentasi PRD mendalam dengan definisi istilah domain terstandarisasi.
                </p>
              </div>
              <div className="p-4 bg-zinc-950/70 border border-zinc-800/80 rounded-xl space-y-1.5">
                <h4 className="text-xs font-bold text-amber-400">User Journeys & Step Flows</h4>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Peta alur interaksi pengguna dan ekspektasi transisi state sistem.
                </p>
              </div>
              <div className="p-4 bg-zinc-950/70 border border-zinc-800/80 rounded-xl space-y-1.5">
                <h4 className="text-xs font-bold text-amber-400">Screen Map & Behaviors</h4>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Daftar layar, entitas yang digunakan, dan pemicu aksi (triggers/outcomes).
                </p>
              </div>
              <div className="p-4 bg-zinc-950/70 border border-zinc-800/80 rounded-xl space-y-1.5">
                <h4 className="text-xs font-bold text-amber-400">API Contracts & RBAC Matrix</h4>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Kontrak REST API terinci lengkap dengan hak akses per peran pengguna.
                </p>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate("/app/billing")}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold rounded-xl transition-all shadow-md hover:shadow-amber-500/20"
              >
                <span>Lihat Paket Langganan Pro</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
