import { BasicBuildPack, ProBuildPack } from "../../schema/buildPack";

export type AdapterId = "codex" | "gemini" | "claude";

export interface BuildPackAdapter {
  id: AdapterId;
  name: string;
  targetFilename: string; // "AGENTS.md" | "GEMINI.md" | "CLAUDE.md"
  render(pack: BasicBuildPack | ProBuildPack): string;
  files(pack: BasicBuildPack | ProBuildPack): Record<string, string>;
}
