import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const themeCss = readFileSync(
  new URL("../src/theme.css", import.meta.url),
  "utf8",
);

function readCssBlock(source, selector) {
  const selectorIndex = source.indexOf(selector);
  if (selectorIndex === -1) return "";

  const openingBrace = source.indexOf("{", selectorIndex);
  let depth = 0;
  for (let index = openingBrace; index < source.length; index += 1) {
    if (source[index] === "{") depth += 1;
    if (source[index] === "}") depth -= 1;
    if (depth === 0) return source.slice(selectorIndex, index + 1);
  }
  return "";
}

function readHexProperties(block) {
  return new Map(
    [...block.matchAll(/(--[a-z-]+):\s*(#[0-9a-f]{6})/gi)].map((match) => [
      match[1],
      match[2],
    ]),
  );
}

function relativeLuminance(hex) {
  const channels = hex
    .slice(1)
    .match(/.{2}/g)
    .map((channel) => Number.parseInt(channel, 16) / 255)
    .map((channel) =>
      channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
    );
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(first, second) {
  const firstLuminance = relativeLuminance(first);
  const secondLuminance = relativeLuminance(second);
  return (
    (Math.max(firstLuminance, secondLuminance) + 0.05) /
    (Math.min(firstLuminance, secondLuminance) + 0.05)
  );
}

const themeMapping = readCssBlock(themeCss, "@theme inline");
const cssWithoutMapping = themeCss.replace(themeMapping, "");
assert.ok(!themeMapping.includes(":root"));
assert.ok(!themeMapping.includes('[data-theme="builder"]'));
assert.ok(cssWithoutMapping.includes(":root"));
assert.ok(cssWithoutMapping.includes('[data-theme="builder"]'));

for (const mapping of [
  "--color-primary: var(--rangkai-color-primary)",
  "--color-secondary: var(--rangkai-color-secondary)",
  "--color-warning: var(--rangkai-color-warning)",
  "--duration-normal: var(--rangkai-duration-normal)",
]) {
  assert.ok(
    themeMapping.includes(mapping),
    `Missing Tailwind mapping: ${mapping}`,
  );
}

const reducedMotion = readCssBlock(
  themeCss,
  "@media (prefers-reduced-motion: reduce)",
);
for (const token of ["instant", "quick", "normal", "emphasis"]) {
  assert.ok(
    reducedMotion.includes(`--rangkai-duration-${token}: 0ms`),
    `Reduced motion must reset ${token}`,
  );
}

const contrastPairs = [
  ["--rangkai-color-foreground", "--rangkai-color-background"],
  ["--rangkai-color-muted", "--rangkai-color-background"],
  ["--rangkai-color-on-primary", "--rangkai-color-primary"],
  ["--rangkai-color-on-secondary", "--rangkai-color-secondary"],
  ["--rangkai-color-on-warning", "--rangkai-color-warning"],
  ["--rangkai-color-on-destructive", "--rangkai-color-destructive"],
];

for (const selector of [":root", '[data-theme="builder"]']) {
  const properties = readHexProperties(readCssBlock(themeCss, selector));
  for (const [foregroundToken, backgroundToken] of contrastPairs) {
    const foreground = properties.get(foregroundToken);
    const background = properties.get(backgroundToken);
    assert.ok(foreground, `${selector} must define ${foregroundToken}`);
    assert.ok(background, `${selector} must define ${backgroundToken}`);
    assert.ok(
      contrastRatio(foreground, background) >= 4.5,
      `${selector}: ${foregroundToken} on ${backgroundToken} must meet WCAG AA`,
    );
  }
}

console.log("Theme CSS contract passed.");
