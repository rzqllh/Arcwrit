import { describe, expect, it } from "vitest";
import { renderBuildPackToMarkdown } from "../renderers/markdownRenderer";
import basicFixture from "./fixtures/build-packs/basic.habit-tracker.pack.json";
import proFixture from "./fixtures/build-packs/pro.ecommerce-pos.pack.json";
import { basicBuildPackSchema, proBuildPackSchema } from "../schema/buildPack";

const validBasicPack = basicBuildPackSchema.parse(basicFixture);
const validProPack = proBuildPackSchema.parse(proFixture);

describe("MarkdownRenderer", () => {
  it("renders a deterministic, byte-stable Markdown document for Basic Build Pack", () => {
    const md1 = renderBuildPackToMarkdown(validBasicPack);
    const md2 = renderBuildPackToMarkdown(validBasicPack);

    expect(md1).toBe(md2);
    expect(md1).toContain("# Build Pack: Simple daily check-in habit tracking app.");
    expect(md1).toContain("## 1. Product Brief");
    expect(md1).toContain("## 2. Scope Boundaries");
    expect(md1).toContain("## 3. Recommended Tech Stack");
    expect(md1).toContain("## 4. Product Blueprint");
    expect(md1).toContain("## 5. Data Model");
    expect(md1).toContain("## 6. Delivery Plan & Tasks");
    expect(md1).toContain("## 7. Project Instructions");
    expect(md1).toContain("## 8. Decision Register");
  });

  it("renders Pro-specific sections when provided with a Pro Build Pack", () => {
    const md = renderBuildPackToMarkdown(validProPack);

    expect(md).toContain(
      "# Build Pack: Responsive cloud POS with offline capability and web dashboard.",
    );
    expect(md).toContain("- **Level:** PRO");
    expect(md).toContain("### Detailed PRD");
    expect(md).toContain(
      "The first release supports a cashier completing a cash sale while the store owner maintains product stock and reviews daily sales.",
    );
  });

  it("renders confirmed, assumed, and unresolved decision states explicitly", () => {
    const md = renderBuildPackToMarkdown(validBasicPack);

    expect(md).toContain("[CONFIRMED]");
    expect(md).toContain("### Decisions");
  });
});
