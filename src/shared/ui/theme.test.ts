/// <reference types="node" />
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../../app/styles/global.css", import.meta.url), "utf8");
const rootEnd = /\r?\n}\r?\n/.exec(css);
if (!rootEnd) throw new Error("global.css has no closing root token block");
const lightBlock = /@media \(prefers-color-scheme: light\)\s*\{\s*:root:not\(\[data-theme="dark"\]\)\s*\{([^}]+)\}\s*\}/.exec(css);
if (!lightBlock) throw new Error("Missing light theme");
const tokenBlock = css.slice(0, rootEnd.index);
const tokens = new Map([...tokenBlock.matchAll(/(--[\w-]+):\s*(#[a-f\d]{6});/gi)].map((match) => [match[1], match[2]]));
function luminance(hex: string): number {
  const rgb = [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255)
    .map((value) => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
  return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
}
const lightTokens = new Map([...lightBlock[1].matchAll(/(--[\w-]+):\s*(#[a-f\d]{6});/gi)].map((match) => [match[1], match[2]]));
function contrast(first: string, second: string, palette = tokens): number {
  const a = luminance(palette.get(first)!); const b = luminance(palette.get(second)!);
  return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
}

describe("theme accessibility", () => {
  it("meets AA for ordinary text, semantic statuses and button text", () => {
    const pairs = [
      ["--text", "--canvas"], ["--text", "--surface"], ["--text-muted", "--surface"],
      ["--text-muted", "--surface-hover"], ["--text-code", "--inset"],
      ["--accent", "--accent-subtle"], ["--success", "--success-subtle"], ["--success", "--surface"], ["--danger", "--danger-subtle"],
      ["--warning", "--warning-subtle"], ["--info", "--info-subtle"],
      ["--text-on-accent", "--accent"], ["--text-on-danger", "--danger"],
    ];
    for (const palette of [tokens, lightTokens]) {
      for (const [text, surface] of pairs) expect(contrast(text, surface, palette), `${text} on ${surface}`).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast("--border-strong", "--inset")).toBeGreaterThanOrEqual(3);
    expect(contrast("--accent", "--surface")).toBeGreaterThanOrEqual(3);
  });

  it("keeps raw theme colors, type sizes and radii inside the token block", () => {
    const explicit = /:root\[data-theme="light"\]\s*\{([^}]+)\}/.exec(css);
    expect(explicit?.[1]).toBe(lightBlock[1]);
    const body = css.slice(rootEnd.index + rootEnd[0].length).replace(lightBlock[0], "").replace(explicit?.[0] ?? "", "");
    expect(body).not.toMatch(/#[a-f\d]{3,8}\b|rgba?\(/i);
    expect(body).not.toMatch(/font-size:\s*\d/);
    expect(body).not.toMatch(/border-radius:\s*\d+px/);
    expect(body).toContain("prefers-reduced-motion");
    expect(body).toContain("forced-colors");
  });
});
