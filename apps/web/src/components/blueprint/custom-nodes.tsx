import type {
  BlueprintNode,
  BlueprintNodeType,
  DecisionState,
} from "@rangkai/shared";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { Check, HelpCircle, Sparkles } from "lucide-react";
import React from "react";

export interface BlueprintNodeData extends Record<string, unknown> {
  node: BlueprintNode;
  selected?: boolean;
}

const DECISION_BADGES: Record<
  DecisionState,
  { label: string; icon: React.ReactNode; className: string }
> = {
  confirmed: {
    label: "Confirmed",
    icon: <Check className="w-3 h-3 text-emerald-400" aria-hidden="true" />,
    className: "border-emerald-500/40 bg-emerald-950/40 text-emerald-300",
  },
  assumed: {
    label: "AI Asumsi",
    icon: <Sparkles className="w-3 h-3 text-amber-400" aria-hidden="true" />,
    className: "border-amber-500/40 bg-amber-950/40 text-amber-300 border-dashed",
  },
  unresolved: {
    label: "Belum Selesai",
    icon: <HelpCircle className="w-3 h-3 text-rose-400" aria-hidden="true" />,
    className: "border-rose-500/40 bg-rose-950/40 text-rose-300 border-dotted",
  },
};

const TYPE_COLORS: Record<BlueprintNodeType, string> = {
  product: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  module: "bg-violet-500/20 text-violet-300 border-violet-500/30",
  feature: "bg-blue-500/20 text-blue-300 border-blue-500/30",
  subfeature: "bg-zinc-700/40 text-zinc-300 border-zinc-600/30",
};

export function BlueprintGraphNode({
  data,
  selected,
}: NodeProps & { data: BlueprintNodeData }) {
  const { node } = data;

  const decisionStateBadge = DECISION_BADGES[node.decisionState];
  const typeColor = TYPE_COLORS[node.type];

  return (
    <div
      className={`relative min-w-[220px] max-w-[280px] p-3 rounded-lg border transition-all text-left bg-zinc-900 shadow-md ${
        node.decisionState === "confirmed"
          ? "border-zinc-700"
          : node.decisionState === "assumed"
            ? "border-amber-500/50 border-dashed"
            : "border-rose-500/50 border-dotted"
      } ${
        selected
          ? "ring-2 ring-violet-500 border-violet-500 shadow-violet-950/50"
          : "hover:border-zinc-500"
      }`}
      role="button"
      tabIndex={0}
      aria-label={`${node.type.toUpperCase()}: ${node.title} (${decisionStateBadge.label})`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="w-2 h-2 !bg-zinc-500 border border-zinc-800"
      />

      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span
          className={`text-[10px] font-bold tracking-wider uppercase px-1.5 py-0.5 rounded border ${typeColor}`}
        >
          {node.type}
        </span>
        <span
          className={`flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-full border ${decisionStateBadge.className}`}
        >
          {decisionStateBadge.icon}
          {decisionStateBadge.label}
        </span>
      </div>

      <div className="font-semibold text-sm text-zinc-100 line-clamp-2 mb-1">
        {node.title}
      </div>

      {node.description ? (
        <p className="text-xs text-zinc-400 line-clamp-2 mb-2 font-normal">
          {node.description}
        </p>
      ) : null}

      <div className="flex items-center gap-1.5 pt-1.5 border-t border-zinc-800 text-[10px] text-zinc-400">
        <span className="bg-zinc-800 px-1.5 py-0.5 rounded font-mono uppercase">
          {node.priority}
        </span>
        <span>•</span>
        <span className="bg-zinc-800 px-1.5 py-0.5 rounded">
          {node.deliveryPhase}
        </span>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="w-2 h-2 !bg-zinc-500 border border-zinc-800"
      />
    </div>
  );
}

export const blueprintNodeTypes = {
  product: BlueprintGraphNode,
  module: BlueprintGraphNode,
  feature: BlueprintGraphNode,
  subfeature: BlueprintGraphNode,
  blueprintNode: BlueprintGraphNode,
};
