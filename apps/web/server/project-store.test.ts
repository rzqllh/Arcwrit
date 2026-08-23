import { describe, expect, it } from "vitest";

import { mapProjectRow } from "./project-store";

describe("project row mapping", () => {
  it("maps a complete archived database row to the shared project contract", () => {
    expect(
      mapProjectRow({
        id: "4deec2d8-e83e-4c6e-974a-1918af52bba7",
        owner_id: "271a583a-92ca-45d7-a1ab-e1bb9cb92065",
        name: "Kasir Kedai",
        slug: "kasir-kedai-4deec2d8",
        subtype: "ecommerce_pos",
        status: "archived",
        planning_depth: "standard",
        engineering_style: "balanced",
        output_language: "id",
        current_revision_id: null,
        created_at: "2026-08-11T08:00:00.000Z",
        updated_at: "2026-08-11T09:00:00.000Z",
        archived_at: "2026-08-11T09:00:00.000Z",
      }),
    ).toEqual({
      id: "4deec2d8-e83e-4c6e-974a-1918af52bba7",
      ownerId: "271a583a-92ca-45d7-a1ab-e1bb9cb92065",
      name: "Kasir Kedai",
      slug: "kasir-kedai-4deec2d8",
      subtype: "ecommerce_pos",
      status: "archived",
      planningDepth: "standard",
      engineeringStyle: "balanced",
      outputLanguage: "id",
      currentRevisionId: null,
      createdAt: "2026-08-11T08:00:00.000Z",
      updatedAt: "2026-08-11T09:00:00.000Z",
      archivedAt: "2026-08-11T09:00:00.000Z",
    });
  });

  it("rejects a database row whose archive state is inconsistent", () => {
    expect(() =>
      mapProjectRow({
        id: "4deec2d8-e83e-4c6e-974a-1918af52bba7",
        owner_id: "271a583a-92ca-45d7-a1ab-e1bb9cb92065",
        name: "Kasir Kedai",
        slug: "kasir-kedai-4deec2d8",
        subtype: "ecommerce_pos",
        status: "archived",
        planning_depth: "standard",
        engineering_style: "balanced",
        output_language: "id",
        current_revision_id: null,
        created_at: "2026-08-11T08:00:00.000Z",
        updated_at: "2026-08-11T09:00:00.000Z",
        archived_at: null,
      }),
    ).toThrow("Archived projects require archivedAt");
  });
});
