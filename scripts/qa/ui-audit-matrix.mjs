/**
 * Pure audit matrix for the browser visual/E2E harness.
 *
 * Keep this file free of Node/DOM dependencies: it is imported by the CLI,
 * by unit tests and (indirectly through plain data) by browser checks.
 */

export const AUDIT_LOCALES = ["en", "ru", "zh"];

export const AUDIT_THEMES = [
  { id: "dark", colorScheme: "dark", canvas: "#15161a" },
  { id: "light", colorScheme: "light", canvas: "#f7f7f9" },
];

export const AUDIT_VIEWPORTS = [
  {
    id: "desktop-1440x900-dpr1",
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    label: "Desktop 1440x900 @1x",
  },
  {
    id: "windows-150-1280x720-dpr1.5",
    width: 1280,
    height: 720,
    deviceScaleFactor: 1.5,
    label: "Desktop 1920x1080 physical @150% (1280x720 CSS)",
  },
  {
    id: "retina-1280x800-dpr2",
    width: 1280,
    height: 800,
    deviceScaleFactor: 2,
    label: "HiDPI 1280x800 @2x",
  },
  {
    id: "tablet-768x1024-dpr2",
    width: 768,
    height: 1024,
    deviceScaleFactor: 2,
    label: "Tablet 768x1024 @2x",
  },
  {
    id: "mobile-390x844-dpr3",
    width: 390,
    height: 844,
    deviceScaleFactor: 3,
    label: "Mobile 390x844 @3x",
  },
  {
    id: "zoom-200-640x360-dpr2",
    width: 640,
    height: 360,
    deviceScaleFactor: 2,
    zoom: 200,
    label: "200% zoom equivalent 640x360 @2x",
  },
];

/** Primary navigation entries declared in `src/app/layout/AppNav.tsx`. */
export const EXPECTED_NAV_LINKS = 11;

export const AUDIT_ROUTES = [
  { id: "dashboard", path: "/", kind: "primary" },
  { id: "reports", path: "/reports", kind: "primary" },
  { id: "settings", path: "/settings", kind: "primary" },
  { id: "config", path: "/config", kind: "primary" },
  { id: "recommendations", path: "/recommendations", kind: "primary" },
  { id: "crawl", path: "/crawl", kind: "primary" },
  { id: "logs", path: "/logs", kind: "primary" },
  { id: "tasks", path: "/tasks", kind: "primary" },
  { id: "portfolio", path: "/portfolio", kind: "primary" },
  { id: "integrations", path: "/integrations", kind: "primary" },
  { id: "onboarding", path: "/onboarding", kind: "primary" },
  { id: "diagnostics", path: "/diagnostics", kind: "primary" },
  {
    id: "dashboard-alias",
    path: "/dashboard",
    kind: "alias",
    resolvesTo: "/",
  },
  {
    id: "not-found",
    path: "/__qa_unknown_route__",
    kind: "not-found",
  },
];

/**
 * Semantic token pairs that must meet WCAG AA for ordinary text in the
 * rendered theme. Mirrors `src/shared/ui/theme.test.ts`.
 */
export const THEME_TOKEN_PAIRS = [
  ["--text", "--canvas"],
  ["--text", "--surface"],
  ["--text-muted", "--surface"],
  ["--text-muted", "--surface-hover"],
  ["--text-code", "--inset"],
  ["--accent", "--accent-subtle"],
  ["--success", "--success-subtle"],
  ["--success", "--surface"],
  ["--danger", "--danger-subtle"],
  ["--warning", "--warning-subtle"],
  ["--info", "--info-subtle"],
  ["--text-on-accent", "--accent"],
  ["--text-on-danger", "--danger"],
];

/** Non-text UI pairs checked against the 3:1 AA threshold. */
export const THEME_NON_TEXT_PAIRS = [
  ["--border-strong", "--inset", 3],
  ["--accent", "--surface", 3],
];

/**
 * Extra rendered-media checks that are orthogonal to the dark/light palette.
 * The audit runs these against every route at the desktop viewport.
 */
export const AUDIT_MEDIA_SCENARIOS = [
  {
    id: "forced-colors",
    media: { colorScheme: "dark", forcedColors: "active" },
  },
  {
    id: "reduced-motion",
    media: { colorScheme: "dark", reducedMotion: "reduce" },
  },
];

export function parseHex(value) {
  const raw = String(value ?? "").trim();
  const short = /^#([a-f\d])([a-f\d])([a-f\d])$/i.exec(raw);
  const full = /^#([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(raw);
  if (!short && !full) {
    throw new Error(`Expected a hex color (#rgb or #rrggbb), got: ${String(value)}`);
  }
  const parts = full
    ? [full[1], full[2], full[3]]
    : [short[1] + short[1], short[2] + short[2], short[3] + short[3]];
  return parts.map((channel) => parseInt(channel, 16) / 255);
}

export function relativeLuminance(hex) {
  const rgb = parseHex(hex).map((value) =>
    value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
  );
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
}

export function contrastRatio(first, second) {
  const a = relativeLuminance(first);
  const b = relativeLuminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function filterBy(values, allowed, key = "id") {
  if (!allowed || allowed.length === 0) {
    return values;
  }
  const allowedSet = new Set(allowed);
  return values.filter((value) => allowedSet.has(value[key]));
}

/**
 * Build the route x theme x viewport/DPI x locale matrix.
 * Optional filters accept arrays of ids; omitted/empty arrays mean "all".
 */
export function buildAuditMatrix(filters = {}) {
  const routes = filterBy(AUDIT_ROUTES, filters.routes);
  const themes = filterBy(AUDIT_THEMES, filters.themes);
  const viewports = filterBy(AUDIT_VIEWPORTS, filters.viewports);
  const locales = filters.locales?.length
    ? AUDIT_LOCALES.filter((locale) => filters.locales.includes(locale))
    : AUDIT_LOCALES;

  const matrix = [];
  for (const locale of locales) {
    for (const theme of themes) {
      for (const viewport of viewports) {
        for (const route of routes) {
          matrix.push({
            id: `${locale}--${theme.id}--${viewport.id}--${route.id}`,
            locale,
            theme,
            viewport,
            route,
          });
        }
      }
    }
  }
  return matrix;
}
