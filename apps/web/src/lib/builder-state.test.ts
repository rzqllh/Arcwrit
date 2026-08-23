import { beforeEach, describe, expect, it } from "vitest";

import {
  clearDraftAnswer,
  clearSessionDrafts,
  getDraftAnswer,
  saveDraftAnswer,
  type DraftAnswer,
} from "./builder-state";

describe("builder draft state manager", () => {
  const SESSION_ID = "sess-123";
  const QUESTION_ID = "q-auth-type";

  beforeEach(() => {
    sessionStorage.clear();
  });

  it("saves and retrieves draft answer for a specific session and question", () => {
    const draft: DraftAnswer = {
      selectedOptionIds: ["opt-oauth", "opt-magic-link"],
      customText: "Use Supabase Auth",
      decisionState: "confirmed",
    };

    saveDraftAnswer(SESSION_ID, QUESTION_ID, draft);
    const loaded = getDraftAnswer(SESSION_ID, QUESTION_ID);

    expect(loaded).toEqual(draft);
  });

  it("returns null when no draft exists for session or question", () => {
    expect(getDraftAnswer(SESSION_ID, "non-existent-q")).toBeNull();
    expect(getDraftAnswer("other-session", QUESTION_ID)).toBeNull();
  });

  it("clears specific draft answer after submission", () => {
    saveDraftAnswer(SESSION_ID, QUESTION_ID, { customText: "Draft 1" });
    saveDraftAnswer(SESSION_ID, "q-database", { customText: "PostgreSQL" });

    clearDraftAnswer(SESSION_ID, QUESTION_ID);

    expect(getDraftAnswer(SESSION_ID, QUESTION_ID)).toBeNull();
    expect(getDraftAnswer(SESSION_ID, "q-database")).toEqual({
      customText: "PostgreSQL",
    });
  });

  it("clears all drafts for a session on completion", () => {
    saveDraftAnswer(SESSION_ID, "q-1", { customText: "Ans 1" });
    saveDraftAnswer(SESSION_ID, "q-2", { customText: "Ans 2" });
    saveDraftAnswer("other-sess", "q-1", { customText: "Keep me" });

    clearSessionDrafts(SESSION_ID);

    expect(getDraftAnswer(SESSION_ID, "q-1")).toBeNull();
    expect(getDraftAnswer(SESSION_ID, "q-2")).toBeNull();
    expect(getDraftAnswer("other-sess", "q-1")).toEqual({ customText: "Keep me" });
  });

  it("handles corrupted JSON storage gracefully without throwing", () => {
    const key = `rangkai_draft_${SESSION_ID}_${QUESTION_ID}`;
    sessionStorage.setItem(key, "invalid {json}");

    expect(getDraftAnswer(SESSION_ID, QUESTION_ID)).toBeNull();
  });
});
