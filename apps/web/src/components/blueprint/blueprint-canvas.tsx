import type { BlueprintDependency, BlueprintNode } from "@rangkai/shared";
import {
  Background,
  BackgroundVariant,
  Controls,
  ReactFlow,
  type Edge,
  type Node,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import dagre from "dagre";
import React, { useMemo } from "react";

import { blueprintNodeTypes, type BlueprintNodeData } from "./custom-nodes";

export interface BlueprintCanvasProps {
  nodes: BlueprintNode[];
  dependencies: BlueprintDependency[];
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
}

const NODE_WIDTH = 250;
const NODE_HEIGHT = 120;

export function layoutBlueprint(
  nodes: BlueprintNode[],
  dependencies: BlueprintDependency[],
  direction: "LR" | "TB" = "LR",
): { nodes: Node<BlueprintNodeData>[]; edges: Edge[] } {
  if (nodes.length === 0) {
    return { nodes: [], edges: [] };
  }

  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));
  dagreGraph.setGraph({
    rankdir: direction,
    nodesep: 40,
    ranksep: 80,
  });

  for (const node of nodes) {
    dagreGraph.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  }

  const flowEdges: Edge[] = [];

  // 1. Hierarchy edges (Parent -> Child)
  for (const node of nodes) {
    if (node.parentId && nodes.some((n) => n.id === node.parentId)) {
      const edgeId = `hierarchy-${node.parentId}-${node.id}`;
      dagreGraph.setEdge(node.parentId, node.id);
      flowEdges.push({
        id: edgeId,
        source: node.parentId,
        target: node.id,
        type: "smoothstep",
        style: { stroke: "#52525b", strokeWidth: 1.5 },
      });
    }
  }

  // 2. Custom dependency edges
  for (const dep of dependencies) {
    if (
      nodes.some((n) => n.id === dep.fromId) &&
      nodes.some((n) => n.id === dep.toId)
    ) {
      const edgeId = `dep-${dep.fromId}-${dep.toId}-${dep.type}`;
      dagreGraph.setEdge(dep.fromId, dep.toId);
      flowEdges.push({
        id: edgeId,
        source: dep.fromId,
        target: dep.toId,
        type: "default",
        animated: true,
        style: { stroke: "#8b5cf6", strokeWidth: 2, strokeDasharray: "4 2" },
        label: dep.type,
        labelStyle: { fill: "#a78bfa", fontSize: 10, fontWeight: 600 },
      });
    }
  }

  dagre.layout(dagreGraph);

  const flowNodes: Node<BlueprintNodeData>[] = nodes.map((node) => {
    const nodeWithPos = dagreGraph.node(node.id);
    return {
      id: node.id,
      type: "blueprintNode",
      position: {
        x: nodeWithPos.x - NODE_WIDTH / 2,
        y: nodeWithPos.y - NODE_HEIGHT / 2,
      },
      data: {
        node,
      },
    };
  });

  return { nodes: flowNodes, edges: flowEdges };
}

export function BlueprintCanvas({
  nodes,
  dependencies,
  selectedNodeId,
  onSelectNode,
}: BlueprintCanvasProps) {
  const { flowNodes, flowEdges } = useMemo(() => {
    const { nodes: rawNodes, edges } = layoutBlueprint(nodes, dependencies);
    const nodesWithSelection = rawNodes.map((n) => ({
      ...n,
      selected: n.id === selectedNodeId,
    }));
    return { flowNodes: nodesWithSelection, flowEdges: edges };
  }, [nodes, dependencies, selectedNodeId]);

  if (nodes.length === 0) {
    return (
      <div className="w-full h-full min-h-[400px] flex items-center justify-center p-8 text-center text-sm text-zinc-400 border border-zinc-800 rounded-lg bg-zinc-950">
        <div>
          <p className="font-semibold text-zinc-300 text-base mb-1">
            Blueprint kosong
          </p>
          <p>Mulai menjawab pertanyaan untuk membentuk struktur canvas.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full min-h-[500px] border border-zinc-800 rounded-lg bg-zinc-950 overflow-hidden relative">
      <ReactFlow
        nodes={flowNodes}
        edges={flowEdges}
        nodeTypes={blueprintNodeTypes}
        onNodeClick={(_, node) => onSelectNode(node.id)}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.2}
        maxZoom={1.5}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="#27272a"
        />
        <Controls
          showInteractive={false}
          className="!bg-zinc-900 !border-zinc-800 !shadow-lg [&>button]:!bg-zinc-900 [&>button]:!border-zinc-800 [&>button]:!fill-zinc-300 hover:[&>button]:!bg-zinc-800"
        />
      </ReactFlow>
    </div>
  );
}
