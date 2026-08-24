import type {
  Blueprint,
  BlueprintDependency,
  BlueprintNode,
} from "@rangkai/shared";
import {
  Background,
  BackgroundVariant,
  Controls,
  ReactFlow,
  useNodesState,
  useEdgesState,
  type Edge,
  type Node,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import dagre from "dagre";
import React, { useEffect, useMemo } from "react";

import { blueprintNodeTypes, type BlueprintNodeData } from "./custom-nodes";

export interface BlueprintCanvasProps {
  blueprint?: Blueprint;
  nodes?: BlueprintNode[];
  dependencies?: BlueprintDependency[];
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
}

const NODE_WIDTH = 250;
const NODE_HEIGHT = 120;

export function layoutBlueprint(
  nodes: BlueprintNode[] = [],
  dependencies: BlueprintDependency[] = [],
  direction: "LR" | "TB" = "LR",
): { nodes: Node<BlueprintNodeData>[]; edges: Edge[] } {
  if (!nodes || nodes.length === 0) {
    return { nodes: [], edges: [] };
  }

  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));
  dagreGraph.setGraph({
    rankdir: direction,
    nodesep: 40,
    ranksep: 80,
    marginx: 20,
    marginy: 20,
  });

  for (const node of nodes) {
    dagreGraph.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  }

  for (const dep of dependencies) {
    if (
      nodes.some((n) => n.id === dep.fromId) &&
      nodes.some((n) => n.id === dep.toId)
    ) {
      dagreGraph.setEdge(dep.fromId, dep.toId);
    }
  }

  // Also connect parent-child relationships as visual edges if no explicit dependency
  for (const node of nodes) {
    if (node.parentId && nodes.some((n) => n.id === node.parentId)) {
      const alreadyHasEdge = dependencies.some(
        (d) =>
          (d.fromId === node.parentId && d.toId === node.id) ||
          (d.fromId === node.id && d.toId === node.parentId),
      );
      if (!alreadyHasEdge) {
        dagreGraph.setEdge(node.parentId, node.id);
      }
    }
  }

  dagre.layout(dagreGraph);

  const flowEdges: Edge[] = [];
  const edgeSet = new Set<string>();

  // Add dependency edges
  for (const dep of dependencies) {
    const edgeId = `e-${dep.fromId}-${dep.toId}`;
    if (!edgeSet.has(edgeId)) {
      edgeSet.add(edgeId);
      flowEdges.push({
        id: edgeId,
        source: dep.fromId,
        target: dep.toId,
        animated: dep.type === "requires",
        style: {
          stroke:
            dep.type === "blocks"
              ? "#f43f5e"
              : dep.type === "requires"
                ? "#8b5cf6"
                : "#64748b",
          strokeWidth: 2,
        },
      });
    }
  }

  // Add hierarchy edges
  for (const node of nodes) {
    if (node.parentId && nodes.some((n) => n.id === node.parentId)) {
      const edgeId = `e-parent-${node.parentId}-${node.id}`;
      if (!edgeSet.has(edgeId)) {
        edgeSet.add(edgeId);
        flowEdges.push({
          id: edgeId,
          source: node.parentId,
          target: node.id,
          style: { stroke: "#64748b", strokeWidth: 1.5, strokeDasharray: "4 4" },
        });
      }
    }
  }

  const flowNodes: Node<BlueprintNodeData>[] = nodes.map((node) => {
    const nodeWithPos = dagreGraph.node(node.id) || {
      x: NODE_WIDTH / 2,
      y: NODE_HEIGHT / 2,
    };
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
  blueprint,
  nodes: rawNodesProp,
  dependencies: rawDepsProp,
  selectedNodeId,
  onSelectNode,
}: BlueprintCanvasProps) {
  const nodes = blueprint ? blueprint.nodes : (rawNodesProp ?? []);
  const dependencies = blueprint ? blueprint.dependencies : (rawDepsProp ?? []);

  const { layoutNodes, layoutEdges } = useMemo(() => {
    const { nodes: rawNodes, edges } = layoutBlueprint(nodes, dependencies);
    const nodesWithSelection = rawNodes.map((n) => ({
      ...n,
      selected: n.id === selectedNodeId,
    }));
    return { layoutNodes: nodesWithSelection, layoutEdges: edges };
  }, [nodes, dependencies, selectedNodeId]);

  const [flowNodes, setFlowNodes, onNodesChange] = useNodesState(layoutNodes);
  const [flowEdges, setFlowEdges, onEdgesChange] = useEdgesState(layoutEdges);

  useEffect(() => {
    setFlowNodes(layoutNodes);
    setFlowEdges(layoutEdges);
  }, [layoutNodes, layoutEdges, setFlowNodes, setFlowEdges]);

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
    <div className="w-full h-full min-h-[500px] border border-zinc-800 rounded-lg bg-zinc-950 overflow-hidden relative group">
      <ReactFlow
        nodes={flowNodes}
        edges={flowEdges}
        nodeTypes={blueprintNodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={(_, node) => onSelectNode(node.id)}
        nodesDraggable={true}
        nodesConnectable={false}
        elementsSelectable={true}
        panOnDrag={true}
        zoomOnScroll={true}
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

      {/* Floating Canvas Quick Guide */}
      <div className="absolute bottom-3 left-3 z-10 hidden sm:flex items-center gap-2 px-2.5 py-1 text-[11px] font-medium text-zinc-400 bg-zinc-900/80 backdrop-blur border border-zinc-800/80 rounded-md pointer-events-none select-none shadow-sm">
        <span className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
          Drag node untuk reposisi
        </span>
        <span className="text-zinc-600">•</span>
        <span>Scroll untuk zoom</span>
        <span className="text-zinc-600">•</span>
        <span>Drag kanvas untuk pan</span>
      </div>
    </div>
  );
}
