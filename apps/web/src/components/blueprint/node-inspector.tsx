import type {
  BlueprintNode,
  BlueprintPriority,
  DecisionState,
} from "@rangkai/shared";
import { Check, Sparkles, X } from "lucide-react";
import React, { useEffect, useState } from "react";

export interface NodeInspectorProps {
  node: BlueprintNode | null;
  isOpen: boolean;
  onClose: () => void;
  onSaveNode?: (nodeId: string, updates: Partial<BlueprintNode>) => void;
}

export function NodeInspector({
  node,
  isOpen,
  onClose,
  onSaveNode,
}: NodeInspectorProps) {
  const [title, setTitle] = useState(node?.title ?? "");
  const [description, setDescription] = useState(node?.description ?? "");
  const [priority, setPriority] = useState<BlueprintPriority>(
    node?.priority ?? "must",
  );

  useEffect(() => {
    if (node) {
      setTitle(node.title);
      setDescription(node.description ?? "");
      setPriority(node.priority);
    }
  }, [node]);

  if (!isOpen || !node) return null;

  function handleSave(decisionStateOverride?: DecisionState) {
    if (!node || !onSaveNode) return;
    onSaveNode(node.id, {
      title: title.trim() || node.title,
      description: description.trim() || undefined,
      priority,
      ...(decisionStateOverride ? { decisionState: decisionStateOverride } : {}),
    });
  }

  return (
    <aside
      aria-label={`Detail Node: ${node.title}`}
      className="fixed inset-y-0 right-0 w-full sm:w-96 bg-zinc-900 border-l border-zinc-800 shadow-2xl p-6 flex flex-col z-50 overflow-y-auto"
    >
      <div className="flex items-center justify-between pb-4 mb-4 border-b border-zinc-800">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-violet-400 bg-violet-950/60 px-2 py-0.5 rounded border border-violet-800">
            {node.type}
          </span>
          <h2 className="text-lg font-bold text-zinc-100 mt-1">Detail Node</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
          aria-label="Tutup panel detail"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <div className="space-y-4 flex-1">
        {/* Title Input */}
        <div>
          <label
            htmlFor="node-inspector-title"
            className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5"
          >
            Nama Elemen
          </label>
          <input
            id="node-inspector-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3 py-2 bg-zinc-950 border border-zinc-700 rounded-lg text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
        </div>

        {/* Description Input */}
        <div>
          <label
            htmlFor="node-inspector-desc"
            className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5"
          >
            Deskripsi
          </label>
          <textarea
            id="node-inspector-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Tambahkan detail atau penjelasan teknis..."
            className="w-full px-3 py-2 bg-zinc-950 border border-zinc-700 rounded-lg text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none"
          />
        </div>

        {/* Priority & Delivery Phase */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="node-inspector-priority"
              className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5"
            >
              Prioritas (MoSCoW)
            </label>
            <select
              id="node-inspector-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as BlueprintPriority)}
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-700 rounded-lg text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-violet-500 uppercase font-mono"
            >
              <option value="must">MUST (Wajib)</option>
              <option value="should">SHOULD (Penting)</option>
              <option value="could">COULD (Opsional)</option>
              <option value="wont_now">WONT (Ditunda)</option>
            </select>
          </div>
          <div>
            <span className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5">
              Fase Rilis
            </span>
            <div className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-300 font-mono">
              {node.deliveryPhase}
            </div>
          </div>
        </div>

        {/* Decision & Provenance Status */}
        <div className="p-4 bg-zinc-950/60 border border-zinc-800 rounded-lg space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-400">Status Keputusan:</span>
            <span
              className={`font-semibold capitalize px-2 py-0.5 rounded text-[11px] ${
                node.decisionState === "confirmed"
                  ? "bg-emerald-950 text-emerald-300 border border-emerald-800"
                  : node.decisionState === "assumed"
                    ? "bg-amber-950 text-amber-300 border border-amber-800"
                    : "bg-rose-950 text-rose-300 border border-rose-800"
              }`}
            >
              {node.decisionState}
            </span>
          </div>

          {node.sourceAnswerIds && node.sourceAnswerIds.length > 0 ? (
            <div className="text-xs">
              <span className="text-zinc-400 block mb-1">Rujukan Jawaban:</span>
              <div className="flex flex-wrap gap-1">
                {node.sourceAnswerIds.map((ansId: string) => (
                  <span
                    key={ansId}
                    className="bg-zinc-800 text-zinc-300 px-1.5 py-0.5 rounded font-mono text-[10px]"
                  >
                    {ansId}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {/* Quick action: Confirm AI assumption */}
        {node.decisionState === "assumed" ? (
          <button
            type="button"
            onClick={() => handleSave("confirmed")}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/40 text-sm font-semibold transition-colors"
          >
            <Sparkles className="w-4 h-4 text-amber-400" aria-hidden="true" />
            Konfirmasi Asumsi AI
          </button>
        ) : null}
      </div>

      <div className="pt-4 border-t border-zinc-800 flex gap-2">
        <button
          type="button"
          onClick={() => handleSave()}
          className="flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-sm transition-colors"
        >
          <Check className="w-4 h-4" aria-hidden="true" />
          Simpan Perubahan
        </button>
      </div>
    </aside>
  );
}
