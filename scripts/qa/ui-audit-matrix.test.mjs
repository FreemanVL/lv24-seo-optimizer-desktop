import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  AUDIT_LOCALES,
  AUDIT_MEDIA_SCENARIOS,
  AUDIT_ROUTES,
  AUDIT_THEMES,
  AUDIT_VIEWPORTS,
  EXPECTED_NAV_LINKS,
  THEME_TOKEN_PAIRS,
  buildAuditMatrix,
  contrastRatio,
  relativeLuminance,
} from "./ui-audit-matrix.mjs";

const ROUTES_SOURCE = readFileSync(
  new URL("../../src/app/routes.ts", import.meta.url),
  "utf8",
);
const ROUTER_SOURCE = readFileSync(
  new URL("../../src/app/router.tsx", import.meta.url),
  "utf8",
);
const GLOBAL_CSS = readFileSync(
  new URL("../../src/app/styles/global.css", import.meta.url),
  "utf8",
);
const APP_NAV_SOURCE = readFileSync(
  new URL("../../src/app/layout/AppNav.tsx", import.meta.url),
  "utf8",
);

function routePathsFromSource() {
  return [...ROUTES_SOURCE.matchAll(/:\s*"([^"]+)"/g)].map((match) => match[1]);
}

describe("UI audit matrix", () => {
  it("covers every route declared in routes.ts plus the redirect and 404 routes", () => {
    const declared = new Set(routePathsFromSource());
    const primary = AUDIT_ROUTES.filter((route) => route.kind === "primary");
    expect(new Set(primary.map((route) => route.path))).toEqual(declared);

    const ids = new Set(AUDIT_ROUTES.map((route) => route.id));
    expect(new Set(AUDIT_ROUTES.map((route) => route.path)).size).toBe(
      AUDIT_ROUTES.length,
    );
    expect(ids.size).toBe(AUDIT_ROUTES.length);

    expect(AUDIT_ROUTES).toContainEqual(
      expect.objectContaining({
        id: "dashboard-alias",
        path: "/dashboard",
        kind: "alias",
        resolvesTo: "/",
      }),
    );
    expect(AUDIT_ROUTES).toContainEqual(
      expect.objectContaining({ id: "not-found", kind: "not-found" }),
    );
    for (const route of primary) {
      expect(ROUTER_SOURCE).toContain(`ROUTES.${route.id}`);
    }
  });

  it("tracks the primary navigation link count from AppNav.tsx", () => {
    const navBlock = /export const NAV_ITEMS[\s\S]*?\];/.exec(APP_NAV_SOURCE)?.[0];
    expect(navBlock).toBeTruthy();
    const entries = [...navBlock.matchAll(/\{\s*to:\s*ROUTES\./g)];
    expect(entries).toHaveLength(EXPECTED_NAV_LINKS);
  });

  it("spans all locales, both system themes, DPI 1..3 and responsive/zoom widths", () => {
    expect(AUDIT_LOCALES).toEqual(["en", "ru", "zh"]);
    expect(AUDIT_THEMES.map((theme) => theme.id)).toEqual(["dark", "light"]);
    expect(new Set(AUDIT_VIEWPORTS.map((item) => item.deviceScaleFactor))).toEqual(
      new Set([1, 1.5, 2, 3]),
    );
    const widths = AUDIT_VIEWPORTS.map((item) => item.width);
    expect(widths.some((width) => width > 900)).toBe(true);
    expect(widths.some((width) => width <= 900 && width > 560)).toBe(true);
    expect(widths.some((width) => width <= 560)).toBe(true);
    expect(AUDIT_VIEWPORTS.some((item) => item.zoom === 200)).toBe(true);
    expect(AUDIT_MEDIA_SCENARIOS.map((item) => item.id)).toEqual([
      "forced-colors",
      "reduced-motion",
    ]);
  });

  it("keeps expected theme canvases in sync with the stylesheet tokens", () => {
    const rootEnd = /\r?\n}\r?\n/.exec(GLOBAL_CSS);
    expect(rootEnd).not.toBeNull();
    const darkBlock = GLOBAL_CSS.slice(0, rootEnd.index);
    const lightBlock =
      /@media \(prefers-color-scheme: light\)\s*\{\s*:root:not\(\[data-theme="dark"\]\)\s*\{([^}]+)\}\s*\}/.exec(
        GLOBAL_CSS,
      );
    expect(lightBlock).not.toBeNull();
    const darkCanvas = /--canvas:\s*(#[a-f\d]{6})/i.exec(darkBlock)?.[1];
    const lightCanvas = /--canvas:\s*(#[a-f\d]{6})/i.exec(lightBlock[1])?.[1];
    expect(AUDIT_THEMES.find((theme) => theme.id === "dark").canvas).toBe(
      darkCanvas.toLowerCase(),
    );
    expect(AUDIT_THEMES.find((theme) => theme.id === "light").canvas).toBe(
      lightCanvas.toLowerCase(),
    );
    expect(AUDIT_THEMES.every((theme) => theme.colorScheme === theme.id)).toBe(
      true,
    );
  });

  it("builds a unique full cross-product and supports filtering", () => {
    const matrix = buildAuditMatrix();
    expect(matrix).toHaveLength(
      AUDIT_ROUTES.length *
        AUDIT_THEMES.length *
        AUDIT_VIEWPORTS.length *
        AUDIT_LOCALES.length,
    );
    expect(new Set(matrix.map((entry) => entry.id)).size).toBe(matrix.length);
    for (const entry of matrix) {
      expect(entry.id).toBe(
        `${entry.locale}--${entry.theme.id}--${entry.viewport.id}--${entry.route.id}`,
      );
    }

    const subset = buildAuditMatrix({
      locales: ["ru"],
      themes: ["light"],
      viewports: ["mobile-390x844-dpr3"],
      routes: ["dashboard"],
    });
    expect(subset).toHaveLength(1);
    expect(subset[0]).toMatchObject({
      id: "ru--light--mobile-390x844-dpr3--dashboard",
      route: { id: "dashboard", path: "/" },
      locale: "ru",
    });
  });

  it("computes WCAG contrast for the runtime theme-token check", () => {
    expect(relativeLuminance("#000000")).toBeCloseTo(0, 8);
    expect(relativeLuminance("#ffffff")).toBeCloseTo(1, 8);
    expect(relativeLuminance("#fff")).toBeCloseTo(1, 8);
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 6);
    expect(contrastRatio("#000", "#fff")).toBeCloseTo(21, 6);
    expect(contrastRatio("#15161a", "#15161a")).toBeCloseTo(1, 8);
    expect(THEME_TOKEN_PAIRS.length).toBeGreaterThanOrEqual(10);
    for (const [text, surface] of THEME_TOKEN_PAIRS) {
      expect(text).toMatch(/^--[\w-]+$/);
      expect(surface).toMatch(/^--[\w-]+$/);
    }
  });
});
