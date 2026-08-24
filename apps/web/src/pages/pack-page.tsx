import { useEffect, useRef, useState } from "react";
import { Project, RevisionDiff } from "@rangkai/shared";
import { ProjectApi, ProjectPackResponse, RevisionItem } from "../lib/api";
import { navigate } from "../lib/navigation";
import { PlanningSessionApi } from "../lib/planning-api";

interface PackPageProps {
  projectId: string;
  api: ProjectApi;
  planningApi?: PlanningSessionApi | null;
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
      <main id="main-content" className="p-8 max-w-5xl mx-auto">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-zinc-800 rounded w-1/3"></div>
          <div className="h-4 bg-zinc-800 rounded w-1/2"></div>
          <div className="h-64 bg-zinc-800 rounded"></div>
        </div>
      </main>
    );
  }

  if (error || !project) {
    return (
      <main id="main-content" className="p-8 max-w-5xl mx-auto">
        <div className="p-6 bg-red-950/40 border border-red-800/60 rounded-xl text-red-200">
          <h2 className="text-xl font-semibold mb-2">Terjadi Gangguan</h2>
          <p>{error || "Project tidak ditemukan."}</p>
          <button
            onClick={() => navigate("/app")}
            className="mt-4 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-sm text-zinc-100"
          >
            Kembali ke Dashboard
          </button>
        </div>
      </main>
    );
  }

  if (!packData) {
    return (
      <main id="main-content" className="p-8 max-w-5xl mx-auto">
        <div className="p-8 bg-zinc-900 border border-zinc-800 rounded-xl text-center">
          <h2 className="text-2xl font-bold text-zinc-100 mb-2">
            Build Pack Belum Tersedia
          </h2>
          <p className="text-zinc-400 max-w-md mx-auto mb-6">
            Project ini belum menyelesaikan sesi perencanaan atau belum melakukan
            finalisasi Build Pack.
          </p>
          <button
            onClick={() => navigate(`/app/project/${projectId}/builder`)}
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-zinc-950 font-medium rounded-lg transition-colors"
          >
            Buka Adaptive Builder
          </button>
        </div>
      </main>
    );
  }

  const { pack, revisionNumber } = packData;
  const isPro = pack.meta.packLevel === "pro";

  return (
    <main id="main-content" className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-800">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-bold text-zinc-100">{project.name}</h1>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider ${
                isPro
                  ? "bg-amber-500/10 text-amber-400 border border-amber-500/30"
                  : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
              }`}
            >
              {isPro ? "Pro Build Pack" : "Basic Build Pack"}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-zinc-800 text-zinc-400">
              Rev #{revisionNumber}
            </span>
          </div>
          <p className="text-sm text-zinc-400">
            Kompilasi kanonikal artefak arsitektur, spesifikasi produk, dan tugas pengembang.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(`/app/project/${projectId}/builder`)}
            className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-sm font-medium rounded-lg transition-colors"
          >
            Edit Blueprint
          </button>
          <button
            onClick={() => navigate(`/app/project/${projectId}/export`)}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-zinc-950 text-sm font-medium rounded-lg transition-colors shadow-sm"
          >
            Ekspor & Adaptor
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-zinc-800 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab("brief")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === "brief"
              ? "bg-zinc-800 text-zinc-100"
              : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40"
          }`}
        >
          1. Ringkasan Produk
        </button>
        <button
          onClick={() => setActiveTab("decisions")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === "decisions"
              ? "bg-zinc-800 text-zinc-100"
              : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40"
          }`}
        >
          2. Keputusan ({pack.decisionRegister.length})
        </button>
        <button
          onClick={() => setActiveTab("stack")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === "stack"
              ? "bg-zinc-800 text-zinc-100"
              : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40"
          }`}
        >
          3. Tech Stack ({pack.recommendedStack.length})
        </button>
        <button
          onClick={() => setActiveTab("dataModel")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === "dataModel"
              ? "bg-zinc-800 text-zinc-100"
              : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40"
          }`}
        >
          4. Data Model ({pack.dataModel.entities.length})
        </button>
        <button
          onClick={() => setActiveTab("delivery")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === "delivery"
              ? "bg-zinc-800 text-zinc-100"
              : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40"
          }`}
        >
          5. Rencana Tugas ({pack.delivery.tasks.length})
        </button>
        <button
          onClick={() => setActiveTab("revisions")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === "revisions"
              ? "bg-zinc-800 text-zinc-100"
              : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40"
          }`}
        >
          6. Riwayat Versi ({revisions.length || 1})
        </button>
        {!isPro && (
          <button
            onClick={() => setActiveTab("pro")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === "pro"
                ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                : "text-amber-400/70 hover:text-amber-300 hover:bg-amber-500/10"
            }`}
          >
            ✨ Pro Preview
          </button>
        )}
      </div>

      {/* Tab Contents */}
      <div className="space-y-6">
        {activeTab === "brief" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-5 bg-zinc-900 border border-zinc-800 rounded-xl space-y-2">
              <span className="text-xs font-semibold uppercase text-zinc-400">
                Problem Statement
              </span>
              <p className="text-zinc-200 text-base leading-relaxed">
                {pack.brief.problem}
              </p>
            </div>
            <div className="p-5 bg-zinc-900 border border-zinc-800 rounded-xl space-y-2">
              <span className="text-xs font-semibold uppercase text-zinc-400">
                Target User
              </span>
              <p className="text-zinc-200 text-base leading-relaxed">
                {pack.brief.targetUser}
              </p>
            </div>
            <div className="p-5 bg-zinc-900 border border-zinc-800 rounded-xl space-y-2">
              <span className="text-xs font-semibold uppercase text-zinc-400">
                Proposed Solution
              </span>
              <p className="text-zinc-200 text-base leading-relaxed">
                {pack.brief.proposedSolution}
              </p>
            </div>
            <div className="p-5 bg-zinc-900 border border-zinc-800 rounded-xl space-y-2">
              <span className="text-xs font-semibold uppercase text-emerald-400">
                First-Success Milestone
              </span>
              <p className="text-zinc-200 text-base leading-relaxed font-medium">
                {pack.brief.firstSuccessAction}
              </p>
            </div>

            {/* Scope Box */}
            <div className="col-span-1 md:col-span-2 p-5 bg-zinc-900 border border-zinc-800 rounded-xl space-y-4">
              <h3 className="text-sm font-semibold text-zinc-200">Batasan Ruang Lingkup (Scope)</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="text-xs font-semibold text-emerald-400 uppercase mb-2">
                    In Scope (MVP)
                  </h4>
                  <ul className="space-y-1 text-sm text-zinc-300">
                    {pack.scope.inScope.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-emerald-500">✓</span> {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-zinc-400 uppercase mb-2">
                    Out of Scope (Ditunda)
                  </h4>
                  <ul className="space-y-1 text-sm text-zinc-400">
                    {pack.scope.outOfScope.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-zinc-600">✕</span> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "decisions" && (
          <div className="p-5 bg-zinc-900 border border-zinc-800 rounded-xl space-y-4">
            <h3 className="text-base font-semibold text-zinc-100">
              Decision & Assumption Register
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 text-xs uppercase">
                    <th className="pb-3 font-semibold">ID / Topik</th>
                    <th className="pb-3 font-semibold">Status</th>
                    <th className="pb-3 font-semibold">Pilihan Keputusan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {pack.decisionRegister.map((dec) => (
                    <tr key={dec.id} className="hover:bg-zinc-800/30">
                      <td className="py-3 font-mono text-xs text-zinc-300">
                        {dec.id}
                        <div className="text-zinc-500 font-sans text-xs">{dec.topic}</div>
                      </td>
                      <td className="py-3">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-semibold uppercase ${
                            dec.state === "confirmed"
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                              : dec.state === "assumed"
                              ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                              : "bg-red-500/10 text-red-400 border border-red-500/20"
                          }`}
                        >
                          {dec.state}
                        </span>
                      </td>
                      <td className="py-3 text-zinc-200">
                        {"selectedValue" in dec
                          ? typeof dec.selectedValue === "object"
                            ? JSON.stringify(dec.selectedValue)
                            : String(dec.selectedValue)
                          : "Belum diselesaikan"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === "stack" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pack.recommendedStack.map((stack) => (
              <div
                key={stack.id}
                className="p-5 bg-zinc-900 border border-zinc-800 rounded-xl space-y-2"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-base font-semibold text-zinc-100">
                    {stack.technology}
                  </h4>
                  <span className="text-xs font-mono text-zinc-500">{stack.id}</span>
                </div>
                <p className="text-sm text-zinc-300 font-medium">{stack.purpose}</p>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {stack.rationale}
                </p>
              </div>
            ))}
          </div>
        )}

        {activeTab === "dataModel" && (
          <div className="space-y-6">
            <div className="p-5 bg-zinc-900 border border-zinc-800 rounded-xl space-y-4">
              <h3 className="text-base font-semibold text-zinc-100">Entities</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {pack.dataModel.entities.map((entity, idx) => (
                  <div
                    key={idx}
                    className="p-4 bg-zinc-950 border border-zinc-800/80 rounded-lg space-y-1"
                  >
                    <h4 className="text-sm font-semibold text-emerald-400">
                      {entity.name}
                    </h4>
                    <p className="text-xs text-zinc-400">{entity.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {pack.dataModel.relationships.length > 0 && (
              <div className="p-5 bg-zinc-900 border border-zinc-800 rounded-xl space-y-4">
                <h3 className="text-base font-semibold text-zinc-100">Relationships</h3>
                <div className="space-y-2">
                  {pack.dataModel.relationships.map((rel) => (
                    <div
                      key={rel.id}
                      className="flex items-center justify-between p-3 bg-zinc-950 border border-zinc-800/60 rounded-lg text-sm"
                    >
                      <span className="text-zinc-200 font-mono">
                        {rel.fromEntity} → {rel.toEntity}
                      </span>
                      <span className="text-xs text-zinc-400 bg-zinc-800 px-2 py-0.5 rounded">
                        {rel.type.replace(/_/g, " ")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "delivery" && (
          <div className="space-y-6">
            {pack.delivery.phases.map((phase) => (
              <div key={phase.id} className="p-5 bg-zinc-900 border border-zinc-800 rounded-xl space-y-3">
                <div className="flex items-center gap-3">
                  <h4 className="text-base font-bold text-zinc-200">{phase.name}</h4>
                  <span className="text-xs text-zinc-500">{phase.description}</span>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {pack.delivery.tasks
                    .filter((t) => t.phaseId === phase.id)
                    .map((task) => (
                      <div
                        key={task.id}
                        className="p-4 bg-zinc-950 border border-zinc-800 rounded-lg space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-zinc-100">{task.title}</span>
                          <span className="text-xs px-2 py-0.5 rounded bg-zinc-800 text-zinc-400">
                            {task.id}
                          </span>
                        </div>
                        {task.description && (
                          <p className="text-xs text-zinc-400">{task.description}</p>
                        )}
                        <div className="space-y-1">
                          {task.acceptanceCriteria.map((ac) => (
                            <div
                              key={ac.id}
                              className="flex items-center gap-2 text-xs text-zinc-300"
                            >
                              <span className="text-emerald-500">✓</span>
                              {ac.statement}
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

        {activeTab === "revisions" && (
          <div className="space-y-6">
            {!isUserPro && (
              <div className="p-4 bg-amber-950/30 border border-amber-800/50 rounded-xl flex items-center justify-between gap-4">
                <p className="text-xs text-amber-200">
                  ⚡ Tingkatkan ke <strong>Rangkai Pro</strong> untuk melihat riwayat versi lengkap, visualisasi diff, dan memulihkan versi sebelumnya kapan saja.
                </p>
                <button
                  type="button"
                  onClick={() => navigate("/app/billing")}
                  className="px-4 py-1.5 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs rounded-lg whitespace-nowrap"
                >
                  Upgrade ke Pro
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Revision List */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-400">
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
                      className={`p-4 rounded-xl border transition-colors ${
                        selectedDiffRevId === r.id
                          ? "bg-emerald-950/30 border-emerald-500/60 text-emerald-200"
                          : "bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-700"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-mono font-bold text-sm text-zinc-100">
                          Revisi #{r.revisionNumber}
                        </span>
                        <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-zinc-800 text-zinc-400">
                          {r.source}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 mb-3">
                        {new Date(r.createdAt).toLocaleString("id-ID")}
                      </p>

                      {isUserPro && (
                        <div className="flex items-center gap-2 pt-2 border-t border-zinc-800/80">
                          <button
                            type="button"
                            onClick={() => handleSelectDiff(r.id)}
                            className="px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium rounded"
                          >
                            Lihat Diff
                          </button>
                          {r.id !== packData.revisionId && (
                            <button
                              type="button"
                              onClick={() => handleRestore(r.id)}
                              disabled={restoring}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-zinc-950 text-xs font-bold rounded"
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
                <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-400">
                  Perbandingan Perubahan (Diff)
                </h3>

                {diffLoading ? (
                  <div className="p-8 bg-zinc-900 border border-zinc-800 rounded-xl text-center text-zinc-400 text-xs animate-pulse">
                    Menghitung diff arsitektur...
                  </div>
                ) : diffData ? (
                  <div className="p-6 bg-zinc-900 border border-zinc-800 rounded-xl space-y-4">
                    <div className="space-y-1">
                      <span className="text-xs font-semibold text-emerald-400">
                        Ringkasan Perubahan
                      </span>
                      <p className="text-sm text-zinc-200 font-medium">{diffData.summary}</p>
                    </div>

                    {diffData.addedNodes.length > 0 && (
                      <div className="space-y-1">
                        <span className="text-xs font-semibold text-emerald-400">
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
                        <span className="text-xs font-semibold text-red-400">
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
                        <span className="text-xs font-semibold text-emerald-400">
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
                  <div className="p-8 bg-zinc-900 border border-zinc-800 rounded-xl text-center text-zinc-500 text-xs">
                    Pilih salah satu revisi di samping untuk melihat rincian perubahan arsitektur.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === "pro" && !isPro && (
          <div className="p-6 bg-gradient-to-br from-amber-950/30 to-zinc-900 border border-amber-700/40 rounded-xl space-y-4 text-zinc-200">
            <div className="flex items-center gap-3">
              <span className="text-2xl">⚡</span>
              <div>
                <h3 className="text-lg font-bold text-amber-300">
                  Upgrade ke Rangkai Pro untuk Spesifikasi Mendalam
                </h3>
                <p className="text-sm text-zinc-400">
                  Dapatkan spesifikasi arsitektur kelas enterprise yang siap dikerjakan oleh agent AI.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-4 bg-zinc-950/60 border border-zinc-800 rounded-lg space-y-1">
                <h4 className="text-sm font-semibold text-amber-400">Detailed PRD & Glossary</h4>
                <p className="text-xs text-zinc-400">
                  Dokumentasi PRD mendalam dengan definisi istilah domain terstandarisasi.
                </p>
              </div>
              <div className="p-4 bg-zinc-950/60 border border-zinc-800 rounded-lg space-y-1">
                <h4 className="text-sm font-semibold text-amber-400">User Journeys & Step Flows</h4>
                <p className="text-xs text-zinc-400">
                  Peta alur interaksi pengguna dan ekspektasi transisi state sistem.
                </p>
              </div>
              <div className="p-4 bg-zinc-950/60 border border-zinc-800 rounded-lg space-y-1">
                <h4 className="text-sm font-semibold text-amber-400">Screen Map & Behaviors</h4>
                <p className="text-xs text-zinc-400">
                  Daftar layar, entitas yang digunakan, dan pemicu aksi (triggers/outcomes).
                </p>
              </div>
              <div className="p-4 bg-zinc-950/60 border border-zinc-800 rounded-lg space-y-1">
                <h4 className="text-sm font-semibold text-amber-400">API Contracts & RBAC Matrix</h4>
                <p className="text-xs text-zinc-400">
                  Kontrak REST API terinci lengkap dengan hak akses per peran pengguna.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
