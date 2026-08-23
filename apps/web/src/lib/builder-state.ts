import type { DecisionState } from "@rangkai/shared";

export interface DraftAnswer {
  selectedOptionIds?: string[];
  customText?: string;
  decisionState?: DecisionState;
}

function getStorageKey(sessionId: string, questionId: string): string {
  return `rangkai_draft_${sessionId}_${questionId}`;
}

export function saveDraftAnswer(
  sessionId: string,
  questionId: string,
  draft: DraftAnswer,
): void {
  try {
    const key = getStorageKey(sessionId, questionId);
    sessionStorage.setItem(key, JSON.stringify(draft));
  } catch {
    // Storage quota exceeded or sessionStorage unavailable — ignore silently
  }
}

export function getDraftAnswer(
  sessionId: string,
  questionId: string,
): DraftAnswer | null {
  try {
    const key = getStorageKey(sessionId, questionId);
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as DraftAnswer;
  } catch {
    return null;
  }
}

export function clearDraftAnswer(sessionId: string, questionId: string): void {
  try {
    const key = getStorageKey(sessionId, questionId);
    sessionStorage.removeItem(key);
  } catch {
    // Ignore
  }
}

export function clearSessionDrafts(sessionId: string): void {
  try {
    const prefix = `rangkai_draft_${sessionId}_`;
    const keysToRemove: string[] = [];

    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key && key.startsWith(prefix)) {
        keysToRemove.push(key);
      }
    }

    for (const key of keysToRemove) {
      sessionStorage.removeItem(key);
    }
  } catch {
    // Ignore
  }
}
