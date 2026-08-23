import { codexAdapter } from "./codexAdapter";
import { geminiAdapter } from "./geminiAdapter";
import { claudeAdapter } from "./claudeAdapter";
import { AdapterId, BuildPackAdapter } from "./types";

export * from "./types";
export * from "./codexAdapter";
export * from "./geminiAdapter";
export * from "./claudeAdapter";

export const ALL_ADAPTERS: Record<AdapterId, BuildPackAdapter> = {
  codex: codexAdapter,
  gemini: geminiAdapter,
  claude: claudeAdapter,
};

export function getAdapter(id: AdapterId): BuildPackAdapter {
  const adapter = ALL_ADAPTERS[id];
  if (!adapter) {
    throw new Error(`Adapter ${id} tidak ditemukan.`);
  }
  return adapter;
}
