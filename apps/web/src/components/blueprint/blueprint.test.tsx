import type { BlueprintNode, BlueprintDependency } from "@rangkai/shared";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { BlueprintCanvas, layoutBlueprint } from "./blueprint-canvas";
import { BlueprintOutline } from "./blueprint-outline";
import { NodeInspector } from "./node-inspector";

describe("Blueprint UI Components", () => {
  afterEach(() => {
    cleanup();
  });

  const sampleNodes: BlueprintNode[] = [
    {
      id: "node-1",
      title: "Product Root",
      type: "product",
      decisionState: "confirmed",
      priority: "must",
      deliveryPhase: "MVP",
      parentId: null,
      dependencyIds: [],
      sourceAnswerIds: [],
      visibility: "basic",
      createdAt: "2026-08-23T00:00:00.000Z",
      updatedAt: "2026-08-23T00:00:00.000Z",
    },
    {
      id: "node-2",
      title: "Auth Module",
      type: "module",
      decisionState: "assumed",
      priority: "must",
      deliveryPhase: "MVP",
      parentId: "node-1",
      dependencyIds: [],
      sourceAnswerIds: ["ans-1"],
      visibility: "basic",
      description: "User authentication & JWT sessions",
      createdAt: "2026-08-23T00:00:00.000Z",
      updatedAt: "2026-08-23T00:00:00.000Z",
    },
    {
      id: "node-3",
      title: "Google OAuth",
      type: "feature",
      decisionState: "unresolved",
      priority: "should",
      deliveryPhase: "MVP",
      parentId: "node-2",
      dependencyIds: [],
      sourceAnswerIds: [],
      visibility: "basic",
      createdAt: "2026-08-23T00:00:00.000Z",
      updatedAt: "2026-08-23T00:00:00.000Z",
    },
  ];

  const sampleDependencies: BlueprintDependency[] = [
    {
      fromId: "node-2",
      toId: "node-3",
      type: "requires",
    },
  ];

  // -------------------------------------------------------------------------
  // 1. Blueprint Outline Tests
  // -------------------------------------------------------------------------

  it("renders hierarchical outline with node titles, types, and decision states", () => {
    const onSelect = vi.fn();
    render(
      <BlueprintOutline
        nodes={sampleNodes}
        selectedNodeId={null}
        onSelectNode={onSelect}
      />,
    );

    expect(screen.getByText("Product Root")).toBeDefined();
    expect(screen.getByText("Auth Module")).toBeDefined();
    expect(screen.getByText("Google OAuth")).toBeDefined();

    // Badges / semantics
    expect(screen.getByText("Confirmed")).toBeDefined();
    expect(screen.getByText("AI Asumsi")).toBeDefined();
    expect(screen.getByText("Belum Selesai")).toBeDefined();

    fireEvent.click(screen.getByText("Auth Module"));
    expect(onSelect).toHaveBeenCalledWith("node-2");
  });

  it("renders empty state in outline when nodes list is empty", () => {
    render(
      <BlueprintOutline
        nodes={[]}
        selectedNodeId={null}
        onSelectNode={vi.fn()}
      />,
    );

    expect(screen.getByText(/belum ada node blueprint/i)).toBeDefined();
  });

  // -------------------------------------------------------------------------
  // 2. Node Inspector Tests
  // -------------------------------------------------------------------------

  it("allows node inspector to edit title, view metadata, and confirm assumption", () => {
    const onSave = vi.fn();
    const onClose = vi.fn();

    render(
      <NodeInspector
        node={sampleNodes[1]}
        isOpen={true}
        onClose={onClose}
        onSaveNode={onSave}
      />,
    );

    expect(screen.getByDisplayValue("Auth Module")).toBeDefined();
    expect(screen.getByText(/User authentication & JWT sessions/i)).toBeDefined();
    expect(screen.getByText("ans-1")).toBeDefined();

    // Edit title
    fireEvent.change(screen.getByDisplayValue("Auth Module"), {
      target: { value: "Authentication Core" },
    });

    // Confirm assumption action
    const confirmButton = screen.getByRole("button", {
      name: /konfirmasi asumsi/i,
    });
    fireEvent.click(confirmButton);

    expect(onSave).toHaveBeenCalledWith(
      "node-2",
      expect.objectContaining({
        title: "Authentication Core",
        decisionState: "confirmed",
      }),
    );
  });

  it("calls onClose when close button in inspector is clicked", () => {
    const onClose = vi.fn();
    render(
      <NodeInspector
        node={sampleNodes[0]}
        isOpen={true}
        onClose={onClose}
      />,
    );

    const closeBtn = screen.getByRole("button", {
      name: /tutup panel detail/i,
    });
    fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // 3. Layout Conversion & Canvas Tests
  // -------------------------------------------------------------------------

  it("layoutBlueprint converts hierarchy and dependencies into Dagre-positioned nodes and edges", () => {
    const { nodes, edges } = layoutBlueprint(sampleNodes, sampleDependencies);

    expect(nodes).toHaveLength(3);
    // Tree hierarchy edges (parent -> child) + custom dependencies
    // node-1 -> node-2 (hierarchy)
    // node-2 -> node-3 (hierarchy)
    // node-2 -> node-3 (requires dependency)
    expect(edges.length).toBeGreaterThanOrEqual(2);

    // Nodes have calculated x, y positions
    for (const node of nodes) {
      expect(node.position.x).toBeTypeOf("number");
      expect(node.position.y).toBeTypeOf("number");
      expect(node.data.node).toBeDefined();
    }
  });

  it("renders BlueprintCanvas empty state when no nodes are provided", () => {
    render(
      <BlueprintCanvas
        nodes={[]}
        dependencies={[]}
        selectedNodeId={null}
        onSelectNode={vi.fn()}
      />,
    );

    expect(screen.getByText(/blueprint kosong/i)).toBeDefined();
  });
});
