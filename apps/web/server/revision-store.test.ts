import { describe, expect, it } from "vitest";
import { MemoryRevisionStore } from "./revision-store";
import basicPack from "@rangkai/shared/src/tests/fixtures/build-packs/basic.habit-tracker.pack.json";
import { basicBuildPackSchema } from "@rangkai/shared";

const parsedPack = basicBuildPackSchema.parse(basicPack);
const PROJECT_ID = "11111111-1111-4111-8111-111111111111";
const USER_ID = "22222222-2222-4222-8222-222222222222";

describe("RevisionStore", () => {
  it("creates revisions with auto-incrementing revision numbers", async () => {
    const store = new MemoryRevisionStore();

    const rev1 = await store.createRevision({
      projectId: PROJECT_ID,
      canonicalPack: parsedPack,
      createdBy: USER_ID,
    });

    expect(rev1.revisionNumber).toBe(1);
    expect(rev1.projectId).toBe(PROJECT_ID);

    const rev2 = await store.createRevision({
      projectId: PROJECT_ID,
      canonicalPack: parsedPack,
      createdBy: USER_ID,
      source: "manual_edit",
      parentRevisionId: rev1.id,
    });

    expect(rev2.revisionNumber).toBe(2);
    expect(rev2.parentRevisionId).toBe(rev1.id);

    const latest = await store.getLatestRevision(PROJECT_ID);
    expect(latest?.id).toBe(rev2.id);

    const list = await store.listRevisions(PROJECT_ID);
    expect(list).toHaveLength(2);
    expect(list[0].id).toBe(rev2.id);
  });
});
