export function navigate(path: string, replace = false): void {
  window.history[replace ? "replaceState" : "pushState"]({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

export function safeAppPath(value: string | null, fallback: string): string {
  return value?.startsWith("/app") ? value : fallback;
}
