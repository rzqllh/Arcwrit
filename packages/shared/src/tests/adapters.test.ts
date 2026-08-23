import { describe, expect, it } from "vitest";
import {
  codexAdapter,
  geminiAdapter,
  claudeAdapter,
  getAdapter,
  generateZipFileStructure,
} from "../index";
import basicFixture from "./fixtures/build-packs/basic.habit-tracker.pack.json";
import proFixture from "./fixtures/build-packs/pro.ecommerce-pos.pack.json";
import { basicBuildPackSchema, proBuildPackSchema } from "../schema/buildPack";

const basicPack = basicBuildPackSchema.parse(basicFixture);
const proPack = proBuildPackSchema.parse(proFixture);

describe("Launch Adapters", () => {
  it("renders Codex AGENTS.md deterministically", () => {
    const output = codexAdapter.render(basicPack);
    expect(output).toContain("# AGENTS.md — Simple daily check-in habit tracking app.");
    expect(output).toContain("## Core Engineering Principles");
    expect(output).toContain("## Verification Commands");
    expect(output).toContain("`delivery/tasks.md`");

    const files = codexAdapter.files(basicPack);
    expect(files["AGENTS.md"]).toBeDefined();
    expect(files["delivery/tasks.md"]).toContain("Implement Check-in Habit");
  });

  it("renders Gemini CLI / Antigravity GEMINI.md deterministically", () => {
    const output = geminiAdapter.render(basicPack);
    expect(output).toContain("# GEMINI.md — Simple daily check-in habit tracking app.");
    expect(output).toContain("## System & Project Instructions");
    expect(output).toContain("## Architecture & Tech Stack");
    expect(output).toContain("## Verification Protocol");
  });

  it("renders Claude Code CLAUDE.md deterministically", () => {
    const output = claudeAdapter.render(basicPack);
    expect(output).toContain("# CLAUDE.md — Simple daily check-in habit tracking app.");
    expect(output).toContain("## Summary & Purpose");
    expect(output).toContain("## Workflow & Working Rules");
    expect(output).toContain("## Verification Commands");
  });

  it("gets adapter by id", () => {
    expect(getAdapter("codex").id).toBe("codex");
    expect(getAdapter("gemini").id).toBe("gemini");
    expect(getAdapter("claude").id).toBe("claude");
    expect(() => getAdapter("unknown" as any)).toThrow();
  });
});

describe("ZIP Packaging File Structure", () => {
  it("generates a clean, valid file structure for Basic Build Pack", () => {
    const entries = generateZipFileStructure(basicPack, "gemini");
    const paths = entries.map((e) => e.path);

    expect(paths).toContain("README.md");
    expect(paths).toContain("product/product-brief.md");
    expect(paths).toContain("product/decisions.md");
    expect(paths).toContain("engineering/architecture.md");
    expect(paths).toContain("engineering/data-model.md");
    expect(paths).toContain("delivery/phases.md");
    expect(paths).toContain("delivery/tasks.md");
    expect(paths).toContain("delivery/progress.md");
    expect(paths).toContain("GEMINI.md");
    expect(paths).toContain("agent/GEMINI.md");

    // Pro-exclusive files should NOT be present in Basic pack
    expect(paths).not.toContain("product/prd.md");
    expect(paths).not.toContain("design/user-flows.md");
  });

  it("includes Pro-exclusive design and PRD files when given a Pro Build Pack", () => {
    const entries = generateZipFileStructure(proPack, "codex");
    const paths = entries.map((e) => e.path);

    expect(paths).toContain("README.md");
    expect(paths).toContain("product/prd.md");
    expect(paths).toContain("design/screens.md");
    expect(paths).toContain("engineering/api-contracts.md");
    expect(paths).toContain("AGENTS.md");
    expect(paths).toContain("agent/AGENTS.md");
  });
});
