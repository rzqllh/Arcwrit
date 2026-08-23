import type {
  BlueprintNode,
  BlueprintNodeType,
  DecisionState,
} from "@rangkai/shared";
import {
  Check,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  Sparkles,
} from "lucide-react";
import React, { useState } from "react";

export interface BlueprintOutlineProps {
  nodes: BlueprintNode[];
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
}

interface TreeNode {
  node: BlueprintNode;
  children: TreeNode[];
}

function buildTree(nodes: BlueprintNode[]): TreeNode[] {
  const nodeMap = new Map<string, TreeNode>();
  const roots: TreeNode[] = [];

  for (const node of nodes) {
    nodeMap.set(node.id, { node, children: [] });
  }

  for (const node of nodes) {
    const current = nodeMap.get(node.id)!;
    if (node.parentId && nodeMap.has(node.parentId)) {
      nodeMap.get(node.parentId)!.children.push(current);
    } else {
      roots.push(current);
    }
  }

  return roots;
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

export function BlueprintOutline({
  nodes,
  selectedNodeId,
  onSelectNode,
}: BlueprintOutlineProps) {
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());

  if (nodes.length === 0) {
    return (
      <div className="p-8 text-center text-sm text-zinc-400 border border-zinc-800 rounded-lg bg-zinc-900/50">
        Belum ada node blueprint. Mulai sesi perencanaan untuk membuat struktur project.
      </div>
    );
  }

  const tree = buildTree(nodes);

  function toggleCollapse(nodeId: string, event: React.MouseEvent) {
    event.stopPropagation();
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) {
        next.delete(nodeId);
      } else {
        next.add(nodeId);
      }
      return next;
    });
  }

  function renderTreeItem(item: TreeNode, depth: number = 0) {
    const { node, children } = item;
    const hasChildren = children.length > 0;
    const isCollapsed = collapsedIds.has(node.id);
    const isSelected = selectedNodeId === node.id;

    const decisionBadge = DECISION_BADGES[node.decisionState];
    const typeColor = TYPE_COLORS[node.type];

    return (
      <li key={node.id} className="list-none">
        <div
          role="treeitem"
          aria-selected={isSelected}
          aria-expanded={hasChildren ? !isCollapsed : undefined}
          tabIndex={0}
          onClick={() => onSelectNode(node.id)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onSelectNode(node.id);
            }
          }}
          style={{ paddingLeft: `${depth * 1.25 + 0.5}rem` }}
          className={`flex items-center justify-between gap-3 p-2.5 rounded-lg text-sm transition-colors cursor-pointer border ${
            isSelected
              ? "bg-violet-950/40 border-violet-500 text-zinc-100 ring-1 ring-violet-500"
              : "border-transparent text-zinc-300 hover:bg-zinc-800/60 hover:text-zinc-100"
          }`}
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {hasChildren ? (
              <button
                type="button"
                onClick={(e) => toggleCollapse(node.id, e)}
                className="p-1 rounded hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 transition-colors"
                aria-label={isCollapsed ? "Buka sub-elemen" : "Tutup sub-elemen"}
              >
                {isCollapsed ? (
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            ) : (
              <span className="w-5.5" aria-hidden="true" />
            )}

            <span
              className={`text-[10px] font-bold tracking-wider uppercase px-1.5 py-0.5 rounded border ${typeColor}`}
            >
              {node.type}
            </span>

            <span className="font-medium truncate">{node.title}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-full border ${decisionBadge.className}`}
            >
              {decisionBadge.icon}
              {decisionBadge.label}
            </span>
          </div>
        </div>

        {hasChildren && !isCollapsed ? (
          <ul role="group" className="mt-1 space-y-1">
            {children.map((child) => renderTreeItem(child, depth + 1))}
          </ul>
        ) : null}
      </li>
    );
  }

  return (
    <ul
      role="tree"
      aria-label="Hierarki Blueprint Produk"
      className="space-y-1 p-2 bg-zinc-900 border border-zinc-800 rounded-lg overflow-y-auto"
    >
      {tree.map((root) => renderTreeItem(root, 0))}
    </ul>
  );
}
