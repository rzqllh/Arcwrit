import { useEffect, useRef, useState } from "react";
import { AdapterId, Project } from "@rangkai/shared";
import { ExportResponse, ProjectApi } from "../lib/api";
import { navigate } from "../lib/navigation";

interface ExportPageProps {
  projectId: string;
  api: ProjectApi;
}

type ExportTarget = "markdown" | "codex" | "gemini" | "claude" | "zip";

export function ExportPage({ projectId, api }: ExportPageProps) {
  const [project, setProject] = useState<Project | null>(null);
  const [selectedTarget, setSelectedTarget] = useState<ExportTarget>("gemini");
  const [exportData, setExportData] = useState<ExportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const apiRef = useRef(api);
  apiRef.current = api;

  useEffect(() => {
    let mounted = true;
    async function loadProject() {
      try {
        setLoading(true);
        const p = await apiRef.current.get(projectId);
        if (mounted) setProject(p);
      } catch (err) {
        if (mounted) {
          setError(
            err instanceof Error ? err.message : "Gagal memuat data project.",
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadProject();
    return () => {
      mounted = false;
    };
  }, [projectId]);

  const projectIdForExport = project?.id;
  useEffect(() => {
    let mounted = true;
    async function fetchExport() {
      if (!projectIdForExport) return;
      try {
        setExporting(true);
        let res: ExportResponse;
        if (selectedTarget === "markdown") {
          res = await apiRef.current.exportPack(projectId, { format: "markdown" });
        } else if (selectedTarget === "zip") {
          res = await apiRef.current.exportPack(projectId, {
            format: "zip",
            adapter: "gemini",
          });
        } else {
          res = await apiRef.current.exportPack(projectId, {
            format: "adapter",
            adapter: selectedTarget as AdapterId,
          });
        }
        if (mounted) {
          setExportData(res);
        }
      } catch (err) {
        if (mounted) {
          setError(
            err instanceof Error
              ? err.message
              : "Gagal memproses ekspor Build Pack.",
          );
        }
      } finally {
        if (mounted) setExporting(false);
      }
    }

    fetchExport();
    return () => {
      mounted = false;
    };
  }, [projectId, projectIdForExport, selectedTarget]);

  const handleCopy = async () => {
    if (!exportData?.content) return;
    try {
      await navigator.clipboard.writeText(exportData.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handleDownload = () => {
    if (!exportData) return;

    if (selectedTarget === "zip" && exportData.base64) {
      const binaryString = atob(exportData.base64);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: "application/zip" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = exportData.filename || `${project?.slug || "build-pack"}.zip`;
      a.click();
      URL.revokeObjectURL(url);
    } else if (exportData.content) {
      const blob = new Blob([exportData.content], { type: "text/markdown" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = exportData.filename || `${project?.slug || "build-pack"}.md`;
      a.click();
      URL.revokeObjectURL(url);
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
            onClick={() => navigate(`/app/project/${projectId}/pack`)}
            className="mt-4 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-sm text-zinc-100"
          >
            Kembali ke Build Pack
          </button>
        </div>
      </main>
    );
  }

  return (
    <main id="main-content" className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <button
              onClick={() => navigate(`/app/project/${projectId}/pack`)}
              className="text-xs text-zinc-400 hover:text-zinc-200"
            >
              ← Kembali ke Build Pack
            </button>
          </div>
          <h1 className="text-2xl font-bold text-zinc-100">
            Ekspor & Adaptor: {project.name}
          </h1>
          <p className="text-sm text-zinc-400">
            Pilih format artefak atau adaptor AI agent yang ditargetkan untuk memulai implementasi.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {exportData?.content && (
            <button
              onClick={handleCopy}
              disabled={exporting}
              className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-sm font-medium rounded-lg transition-colors"
            >
              {copied ? "✓ Disalin!" : "Salin Teks"}
            </button>
          )}
          <button
            onClick={handleDownload}
            disabled={exporting || !exportData}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-zinc-950 text-sm font-medium rounded-lg transition-colors shadow-sm disabled:opacity-50"
          >
            Unduh File {exportData?.filename ? `(${exportData.filename})` : ""}
          </button>
        </div>
      </div>

      {/* Target Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <button
          onClick={() => setSelectedTarget("gemini")}
          className={`p-4 rounded-xl border text-left transition-all ${
            selectedTarget === "gemini"
              ? "bg-zinc-800 border-emerald-500/80 shadow-sm"
              : "bg-zinc-900 border-zinc-800 hover:border-zinc-700"
          }`}
        >
          <div className="text-xs font-semibold text-emerald-400 uppercase mb-1">
            Google
          </div>
          <div className="text-sm font-bold text-zinc-100">Gemini CLI</div>
          <div className="text-xs text-zinc-400 mt-1 font-mono">GEMINI.md</div>
        </button>

        <button
          onClick={() => setSelectedTarget("codex")}
          className={`p-4 rounded-xl border text-left transition-all ${
            selectedTarget === "codex"
              ? "bg-zinc-800 border-emerald-500/80 shadow-sm"
              : "bg-zinc-900 border-zinc-800 hover:border-zinc-700"
          }`}
        >
          <div className="text-xs font-semibold text-sky-400 uppercase mb-1">
            OpenAI
          </div>
          <div className="text-sm font-bold text-zinc-100">Codex</div>
          <div className="text-xs text-zinc-400 mt-1 font-mono">AGENTS.md</div>
        </button>

        <button
          onClick={() => setSelectedTarget("claude")}
          className={`p-4 rounded-xl border text-left transition-all ${
            selectedTarget === "claude"
              ? "bg-zinc-800 border-emerald-500/80 shadow-sm"
              : "bg-zinc-900 border-zinc-800 hover:border-zinc-700"
          }`}
        >
          <div className="text-xs font-semibold text-orange-400 uppercase mb-1">
            Anthropic
          </div>
          <div className="text-sm font-bold text-zinc-100">Claude Code</div>
          <div className="text-xs text-zinc-400 mt-1 font-mono">CLAUDE.md</div>
        </button>

        <button
          onClick={() => setSelectedTarget("markdown")}
          className={`p-4 rounded-xl border text-left transition-all ${
            selectedTarget === "markdown"
              ? "bg-zinc-800 border-emerald-500/80 shadow-sm"
              : "bg-zinc-900 border-zinc-800 hover:border-zinc-700"
          }`}
        >
          <div className="text-xs font-semibold text-zinc-400 uppercase mb-1">
            Standard
          </div>
          <div className="text-sm font-bold text-zinc-100">Markdown</div>
          <div className="text-xs text-zinc-400 mt-1 font-mono">.md Bundle</div>
        </button>

        <button
          onClick={() => setSelectedTarget("zip")}
          className={`p-4 rounded-xl border text-left transition-all ${
            selectedTarget === "zip"
              ? "bg-zinc-800 border-emerald-500/80 shadow-sm"
              : "bg-zinc-900 border-zinc-800 hover:border-zinc-700"
          }`}
        >
          <div className="text-xs font-semibold text-purple-400 uppercase mb-1">
            Archive
          </div>
          <div className="text-sm font-bold text-zinc-100">ZIP Package</div>
          <div className="text-xs text-zinc-400 mt-1 font-mono">Folder Tree</div>
        </button>
      </div>

      {/* Preview Section */}
      <div className="p-5 bg-zinc-900 border border-zinc-800 rounded-xl space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-zinc-200">
            Preview Output ({exportData?.filename || "Loading..."})
          </h3>
          {exporting && (
            <span className="text-xs text-emerald-400 animate-pulse">
              Memproses rendering...
            </span>
          )}
        </div>

        {selectedTarget === "zip" && exportData?.files ? (
          <div className="space-y-2">
            <p className="text-xs text-zinc-400">
              Paket ZIP berisi struktur folder siap-pakai berikut:
            </p>
            <div className="p-4 bg-zinc-950 border border-zinc-800 rounded-lg font-mono text-xs text-zinc-300 space-y-1 max-h-96 overflow-y-auto">
              {exportData.files.map((file, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="text-emerald-500">📄</span>
                  <span>{file.path}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <pre className="p-4 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-300 font-mono whitespace-pre-wrap max-h-[32rem] overflow-y-auto leading-relaxed">
            {exportData?.content || "Memuat konten preview..."}
          </pre>
        )}
      </div>
    </main>
  );
}
