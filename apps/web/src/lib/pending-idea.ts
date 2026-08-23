const PENDING_IDEA_KEY = "rangkai.pending-idea";

export function savePendingIdea(value: string): void {
  const idea = value.trim();
  if (idea) {
    sessionStorage.setItem(PENDING_IDEA_KEY, idea);
  } else {
    sessionStorage.removeItem(PENDING_IDEA_KEY);
  }
}

export function readPendingIdea(): string | null {
  const idea = sessionStorage.getItem(PENDING_IDEA_KEY)?.trim();
  return idea || null;
}

export function clearPendingIdea(): void {
  sessionStorage.removeItem(PENDING_IDEA_KEY);
}
