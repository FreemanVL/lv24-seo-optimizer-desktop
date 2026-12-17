/**
 * Shared runtime for the browser QA harness.
 *
 * The harness builds the production web bundle into a temporary directory,
 * serves it on 127.0.0.1 only, injects the safe Tauri IPC mock, blocks every
 * non-local request/WebSocket and drives headless Chromium without a GPU.
 */
import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, extname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  AUDIT_THEMES,
  AUDIT_VIEWPORTS,
  EXPECTED_NAV_LINKS,
  THEME_NON_TEXT_PAIRS,
  THEME_TOKEN_PAIRS,
  contrastRatio,
  parseHex,
} from "./ui-audit-matrix.mjs";
import { createMockPayload } from "./mock-fixtures.mjs";
import { installMockBridge } from "./mock-bridge.mjs";

export const REPO_ROOT = resolve(
  fileURLToPath(new URL("../../", import.meta.url)),
);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
};

export async function loadPlaywright({ repoRoot = REPO_ROOT } = {}) {
  const candidates = [];
  if (process.env.PLAYWRIGHT_MODULE) {
    candidates.push(process.env.PLAYWRIGHT_MODULE);
  }
  candidates.push("playwright");
  const local = join(repoRoot, "node_modules", "playwright", "index.mjs");
  if (existsSync(local)) {
    candidates.push(local);
  }
  const sibling = join(
    repoRoot,
    "..",
    "playwright-render-smoke-018",
    "node_modules",
    "playwright",
    "index.mjs",
  );
  if (existsSync(sibling)) {
    candidates.push(sibling);
  }
  for (const candidate of candidates) {
    try {
      const isPath =
        isAbsolute(candidate) ||
        candidate.startsWith(".") ||
        candidate.includes("\\") ||
        candidate.includes("/");
      const specifier = isPath
        ? pathToFileURL(isAbsolute(candidate) ? candidate : resolve(repoRoot, candidate)).href
        : candidate;
      const mod = await import(specifier);
      if (mod && mod.chromium) {
        return mod;
      }
    } catch {
      // Try the next candidate.
    }
  }
  throw new Error(
    "Playwright is not available. Install it locally (e.g. npm install --no-save playwright) " +
      "or set PLAYWRIGHT_MODULE to the playwright/index.mjs path.",
  );
}

export function hexToRgbString(hex) {
  const [r, g, b] = parseHex(hex);
  return `rgb(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)})`;
}

function withinDirectory(root, candidate) {
  const rel = relative(root, candidate);
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
}

export async function startStaticServer({ outDir }) {
  const rootDir = resolve(outDir);
  const server = createServer(async (req, res) => {
    try {
      const requestUrl = new URL(req.url || "/", "http://127.0.0.1");
      let pathname = decodeURIComponent(requestUrl.pathname);
      if (pathname === "/favicon.ico") {
        res.writeHead(204);
        res.end();
        return;
      }
      if (pathname === "/") {
        pathname = "/index.html";
      }
      const filePath = resolve(rootDir, "." + pathname);
      if (!withinDirectory(rootDir, filePath) || filePath === rootDir) {
        res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("forbidden");
        return;
      }
      const body = await readFile(filePath);
      res.writeHead(200, {
        "Content-Type": MIME_TYPES[extname(filePath).toLowerCase()] || "application/octet-stream",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      });
      res.end(body);
    } catch {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("not found");
    }
  });
  await new Promise((resolveListen, rejectListen) => {
    server.once("error", rejectListen);
    server.listen(0, "127.0.0.1", resolveListen);
  });
  const address = server.address();
  if (!address || typeof address === "string") {
    server.close();
    throw new Error("Static QA server did not bind a TCP port");
  }
  const baseUrl = `http://127.0.0.1:${address.port}`;
  return {
    baseUrl,
    outDir: rootDir,
    close: async () => {
      await new Promise((resolveClose) => server.close(() => resolveClose()));
    },
  };
}

export async function buildAndServe({ repoRoot = REPO_ROOT, keepBuild = false } = {}) {
  const outDir = await mkdtemp(join(tmpdir(), "lv24-seo-ui-qa-"));
  const vite = await import("vite");
  await vite.build({
    root: repoRoot,
    configFile: join(repoRoot, "vite.config.ts"),
    logLevel: "error",
    build: {
      outDir,
      emptyOutDir: true,
      sourcemap: false,
    },
  });
  const server = await startStaticServer({ outDir });
  return {
    baseUrl: server.baseUrl,
    outDir,
    close: async () => {
      await server.close();
      if (!keepBuild) {
        await rm(outDir, { recursive: true, force: true });
      }
    },
  };
}

export async function startAuditRuntime({ baseUrl, repoRoot = REPO_ROOT } = {}) {
  if (baseUrl) {
    const normalized = baseUrl.replace(/\/$/, "");
    return {
      baseUrl: normalized,
      close: async () => {},
      cleanup: async () => {},
    };
  }
  const server = await buildAndServe({ repoRoot });
  return {
    baseUrl: server.baseUrl,
    close: server.close,
    cleanup: server.close,
  };
}

export async function launchAuditBrowser(playwright) {
  return playwright.chromium.launch({
    headless: true,
    chromiumSandbox: true,
    args: [
      "--disable-gpu",
      "--disable-accelerated-2d-canvas",
      "--disable-dev-shm-usage",
      "--force-color-profile=srgb",
      "--hide-scrollbars",
      "--no-first-run",
      "--disable-background-networking",
    ],
  });
}

function normalizeMedia(media) {
  if (!media) {
    return null;
  }
  if (media.media && typeof media.media === "object") {
    return { id: media.id, ...media.media };
  }
  return media;
}

export async function createAuditContext(
  browser,
  {
    baseUrl,
    locale,
    themeId = "dark",
    viewport,
    media,
  },
) {
  const theme =
    AUDIT_THEMES.find((item) => item.id === themeId) || AUDIT_THEMES[0];
  const mediaSpec = normalizeMedia(media);
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    screen: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: viewport.deviceScaleFactor,
    colorScheme: mediaSpec?.colorScheme || theme.colorScheme,
    reducedMotion: mediaSpec?.reducedMotion || "no-preference",
    serviceWorkers: "block",
    acceptDownloads: false,
    timezoneId: "UTC",
    isMobile: false,
    hasTouch: false,
  });

  const payload = createMockPayload();
  await context.addInitScript(installMockBridge, payload);
  await context.addInitScript(
    ({ storageKey, value }) => {
      try {
        if (window.localStorage.getItem(storageKey) === null) {
          window.localStorage.setItem(storageKey, value);
        }
      } catch {
        // Storage is not needed for rendering; the audit records lang mismatch.
      }
    },
    { storageKey: "lv24.locale", value: locale },
  );

  const origin = new URL(baseUrl).origin;
  const network = { blocked: [], blockedWebSockets: 0 };
  await context.route("**/*", async (route) => {
    const request = route.request();
    const url = request.url();
    if (url === origin || url.startsWith(`${origin}/`)) {
      await route.continue();
    } else {
      network.blocked.push(url);
      await route.abort("blockedbyclient");
    }
  });
  if (typeof context.routeWebSocket === "function") {
    await context.routeWebSocket("**/*", (webSocket) => {
      network.blockedWebSockets += 1;
      try {
        webSocket.close({
          code: 1008,
          reason: "blocked by QA harness",
        });
      } catch {
        // The socket may already be closed.
      }
    });
  }

  const page = await context.newPage();
  return { context, page, network, theme };
}

function collectPageMetrics({
  tokenNames,
  expectedRoutePath,
  routeKind,
  locale,
}) {
  const root = document.documentElement;
  const body = document.body;
  const main = document.querySelector("#main-content") || document.querySelector("main");
  const visibleText = main ? main.innerText : "";
  const h1 = document.querySelector("main h1, h1, main h2, h2");
  const h1Rect = h1 ? h1.getBoundingClientRect() : null;
  const rootStyle = getComputedStyle(root);
  const tokens = {};
  for (const name of tokenNames) {
    tokens[name] = rootStyle.getPropertyValue(name).trim();
  }

  const rawKeyPattern =
    /\b(?:nav|app|common|actions|footer|dashboard|reports|settings|config|recommendations|crawl|logs|tasks|portfolio|integrations|onboarding|diagnostics|window|notFound|status|service|delta|metric|backup|indexingAuto|secrets|connectors|mcp|recovery|jobs|errors)\.[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z0-9_]+)*/g;
  const rawKeys = [...new Set(visibleText.match(rawKeyPattern) || [])];

  const rootOverflow =
    root.scrollWidth > root.clientWidth + 1 ||
    body.scrollWidth > window.innerWidth + 1;
  const overflowOffenders = [];
  if (rootOverflow) {
    for (const element of document.querySelectorAll("body *")) {
      const rect = element.getBoundingClientRect();
      if (rect.width > 0 && rect.right > window.innerWidth + 1) {
        const className =
          typeof element.className === "string" && element.className.trim()
            ? "." + element.className.trim().split(/\s+/).slice(0, 2).join(".")
            : "";
        overflowOffenders.push(
          `${element.tagName.toLowerCase()}${className}@${Math.round(rect.right)}`,
        );
        if (overflowOffenders.length >= 5) {
          break;
        }
      }
    }
  }

  const nav = document.querySelector("nav.sidebar-nav");
  const links = nav ? [...nav.querySelectorAll("a.sidebar-link")] : [];
  const visibleLinks = links.filter((link) => {
    const style = getComputedStyle(link);
    const rect = link.getBoundingClientRect();
    return (
      style.display !== "none" &&
      style.visibility !== "hidden" &&
      rect.width > 0 &&
      rect.height > 0
    );
  });
  const active = nav ? nav.querySelector("a.sidebar-link.active") : null;
  const navStyle = nav ? getComputedStyle(nav) : null;
  const navReachable =
    !nav ||
    nav.scrollHeight <= nav.clientHeight + 1 ||
    (navStyle && ["auto", "scroll"].includes(navStyle.overflowY));

  return {
    hash: window.location.hash,
    pathname: window.location.pathname,
    lang: root.lang,
    colorScheme: (rootStyle.colorScheme || "").trim(),
    tokens,
    bodyBackground: getComputedStyle(body).backgroundColor,
    bodyColor: getComputedStyle(body).color,
    h1: h1 ? h1.innerText.trim() : "",
    h1Visible: Boolean(h1Rect && h1Rect.width > 0 && h1Rect.height > 0),
    mainExists: Boolean(main),
    mainTextLength: visibleText.trim().length,
    rawKeys,
    localeScript: {
      cyrillic: /[\u0400-\u04FF]/.test(visibleText),
      cjk: /[\u4e00-\u9fff]/.test(visibleText),
    },
    overflow: {
      rootScrollWidth: root.scrollWidth,
      rootClientWidth: root.clientWidth,
      bodyScrollWidth: body.scrollWidth,
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      offenders: overflowOffenders,
    },
    nav: {
      count: links.length,
      visibleCount: visibleLinks.length,
      activeHref: active ? active.getAttribute("href") : null,
      reachable: Boolean(navReachable),
    },
    screen: {
      width: window.innerWidth,
      height: window.innerHeight,
      dpr: window.devicePixelRatio,
    },
    route: {
      expectedPath: expectedRoutePath,
      kind: routeKind,
    },
    locale,
    mock: window.__QA_MOCK__ ? window.__QA_MOCK__.snapshot() : null,
  };
}

export async function waitForRouteReady(page) {
  await page.waitForFunction(
    () => {
      const main =
        document.querySelector("#main-content") || document.querySelector("main");
      const pill = document.querySelector(".status-pill");
      const loading = document.querySelector(".loading-state");
      return Boolean(
        main &&
          main.innerText.trim().length > 0 &&
          !loading &&
          pill &&
          pill.classList.contains("status-running"),
      );
    },
    null,
    { timeout: 15000 },
  );
  await page.waitForTimeout(80);
}

export async function auditRoute({
  page,
  baseUrl,
  combo,
  network,
  screenshotsDir,
  media = null,
  checkTheme = true,
}) {
  const errors = [];
  const onPageError = (error) => {
    errors.push({
      type: "pageerror",
      message: error instanceof Error ? error.message : String(error),
    });
  };
  const onConsole = (message) => {
    if (message.type() === "error") {
      errors.push({ type: "console", message: message.text() });
    }
  };
  page.on("pageerror", onPageError);
  page.on("console", onConsole);

  const blockedBefore = network.blocked.length;
  const wsBefore = network.blockedWebSockets;
  try {
    // The unique query string forces a fresh document load even when routes
    // differ only by hash, so stores and mock logs never leak between audits.
    const queryKey = media ? `${combo.id}--${media.id}` : combo.id;
    const url = `${baseUrl.replace(/\/$/, "")}/?qa=${encodeURIComponent(queryKey)}#${combo.route.path}`;
    await page.goto(url, {
      waitUntil: "domcontentloaded",
      timeout: 15000,
    });
    if (media) {
      // Playwright resets emulated media on navigation; apply it on the loaded
      // document before collecting styles and the screenshot.
      const mediaSpec = normalizeMedia(media);
      await page.emulateMedia({
        colorScheme: mediaSpec.colorScheme || combo.theme.colorScheme,
        reducedMotion: mediaSpec.reducedMotion || "no-preference",
        forcedColors: mediaSpec.forcedColors || "none",
      });
      await page.waitForTimeout(30);
    }
    await waitForRouteReady(page);

    if (screenshotsDir) {
      const suffix = media ? `--media-${media.id}` : "";
      const file = join(
        screenshotsDir,
        `${combo.id}${suffix}.png`,
      );
      await page.screenshot({
        path: file,
        fullPage: true,
        animations: "disabled",
      });
    }

    const tokenNames = [
      ...new Set([
        ...THEME_TOKEN_PAIRS.flat(),
        ...THEME_NON_TEXT_PAIRS.flatMap(([a, b]) => [a, b]),
      ]),
    ];
    const metrics = await page.evaluate(collectPageMetrics, {
      tokenNames,
      expectedRoutePath: combo.route.path,
      routeKind: combo.route.kind,
      locale: combo.locale,
    });
    const blockedNow = network.blocked.slice(blockedBefore);
    const blockedWs = network.blockedWebSockets - wsBefore;

    const findings = [];
    const addFinding = (code, message, details = {}) => {
      findings.push({
        code,
        route: combo.route.id,
        routePath: combo.route.path,
        locale: combo.locale,
        theme: combo.theme.id,
        viewport: combo.viewport.id,
        ...(media ? { media: media.id } : {}),
        message,
        details,
      });
    };

    for (const error of errors) {
      addFinding(
        error.type === "pageerror" ? "PAGE_ERROR" : "CONSOLE_ERROR",
        error.message,
      );
    }
    if (blockedNow.length > 0) {
      addFinding(
        "EXTERNAL_NETWORK",
        `Blocked ${blockedNow.length} non-local request(s)`,
        { urls: blockedNow.slice(0, 5) },
      );
    }
    if (blockedWs > 0) {
      addFinding("EXTERNAL_WEBSOCKET", `Blocked ${blockedWs} WebSocket(s)`);
    }
    if (!metrics.mock) {
      addFinding("MOCK_BRIDGE_MISSING", "window.__QA_MOCK__ was not installed");
    } else if (metrics.mock.unsupported.length > 0) {
      addFinding(
        "UNSUPPORTED_MOCK_COMMAND",
        `Mock saw unsupported command(s): ${metrics.mock.unsupported
          .map((item) =>
            item.cliCommand
              ? `${item.command}:${item.cliCommand}`
              : item.command,
          )
          .join(", ")}`,
        { unsupported: metrics.mock.unsupported },
      );
    }
    if (!metrics.mainExists || metrics.mainTextLength < 10) {
      addFinding("EMPTY_MAIN", "Main content is missing or empty", {
        mainExists: metrics.mainExists,
        mainTextLength: metrics.mainTextLength,
      });
    }
    if (!metrics.h1 || !metrics.h1Visible) {
      addFinding("MISSING_HEADING", "No visible h1/h2 heading in the page", {
        h1: metrics.h1,
        h1Visible: metrics.h1Visible,
      });
    }
    if (metrics.lang !== combo.locale) {
      addFinding("LANG_MISMATCH", `html[lang] is "${metrics.lang}"`, {
        expected: combo.locale,
        actual: metrics.lang,
      });
    }
    if (combo.locale === "ru" && !metrics.localeScript.cyrillic) {
      addFinding("LOCALE_NOT_APPLIED", "Russian locale has no Cyrillic main text");
    }
    if (combo.locale === "zh" && !metrics.localeScript.cjk) {
      addFinding("LOCALE_NOT_APPLIED", "Chinese locale has no CJK main text");
    }
    if (metrics.rawKeys.length > 0) {
      addFinding("RAW_MESSAGE_KEY", "Raw i18n keys are visible", {
        keys: metrics.rawKeys.slice(0, 10),
      });
    }
    if (checkTheme) {
      if (metrics.colorScheme !== combo.theme.colorScheme) {
        addFinding(
          "THEME_COLOR_SCHEME",
          `color-scheme is "${metrics.colorScheme}"`,
          { expected: combo.theme.colorScheme, actual: metrics.colorScheme },
        );
      }
      const canvas = metrics.tokens["--canvas"]?.toLowerCase();
      if (canvas !== combo.theme.canvas) {
        addFinding(
          "THEME_CANVAS_TOKEN",
          `--canvas is "${metrics.tokens["--canvas"]}"`,
          { expected: combo.theme.canvas, actual: metrics.tokens["--canvas"] },
        );
      }
      const expectedBody = hexToRgbString(combo.theme.canvas);
      if (metrics.bodyBackground !== expectedBody) {
        addFinding(
          "THEME_BODY_BACKGROUND",
          `body background is "${metrics.bodyBackground}"`,
          { expected: expectedBody, actual: metrics.bodyBackground },
        );
      }
      for (const [text, surface] of THEME_TOKEN_PAIRS) {
        const textColor = metrics.tokens[text];
        const surfaceColor = metrics.tokens[surface];
        try {
          const ratio = contrastRatio(textColor, surfaceColor);
          if (ratio < 4.5) {
            addFinding(
              "CONTRAST_FAIL",
              `${text} on ${surface} contrast ${ratio.toFixed(2)} < 4.5`,
              { text, surface, textColor, surfaceColor, ratio },
            );
          }
        } catch (error) {
          addFinding(
            "THEME_TOKEN_MISSING",
            `${text} or ${surface} is not a hex color`,
            { textColor, surfaceColor, error: String(error) },
          );
        }
      }
      for (const [first, second, minimum] of THEME_NON_TEXT_PAIRS) {
        const firstColor = metrics.tokens[first];
        const secondColor = metrics.tokens[second];
        try {
          const ratio = contrastRatio(firstColor, secondColor);
          if (ratio < minimum) {
            addFinding(
              "CONTRAST_NON_TEXT_FAIL",
              `${first} on ${second} contrast ${ratio.toFixed(2)} < ${minimum}`,
              { first, second, firstColor, secondColor, ratio, minimum },
            );
          }
        } catch (error) {
          addFinding(
            "THEME_TOKEN_MISSING",
            `${first} or ${second} is not a hex color`,
            { firstColor, secondColor, error: String(error) },
          );
        }
      }
    }
    if (
      metrics.overflow.rootScrollWidth > metrics.overflow.rootClientWidth + 1 ||
      metrics.overflow.bodyScrollWidth > metrics.overflow.innerWidth + 1
    ) {
      addFinding(
        "HORIZONTAL_OVERFLOW",
        `Horizontal overflow: root ${metrics.overflow.rootScrollWidth}/${metrics.overflow.rootClientWidth}, body ${metrics.overflow.bodyScrollWidth}/${metrics.overflow.innerWidth}`,
        { overflow: metrics.overflow },
      );
    }
    if (
      (combo.route.kind === "primary" && combo.route.id !== "onboarding") ||
      combo.route.id === "dashboard-alias"
    ) {
      const expectedActive = `#${combo.route.id === "dashboard-alias" ? "/" : combo.route.path}`;
      if (metrics.nav.activeHref !== expectedActive) {
        addFinding(
          "ACTIVE_NAV_LINK",
          `Active nav link is "${metrics.nav.activeHref}"`,
          { expected: expectedActive, actual: metrics.nav.activeHref },
        );
      }
    }
    if (metrics.nav.count !== EXPECTED_NAV_LINKS) {
      addFinding(
        "NAV_LINK_COUNT",
        `Expected ${EXPECTED_NAV_LINKS} sidebar links, found ${metrics.nav.count}`,
        { expected: EXPECTED_NAV_LINKS, actual: metrics.nav.count },
      );
    }
    if (metrics.nav.visibleCount !== metrics.nav.count || metrics.nav.count === 0) {
      addFinding(
        "NAV_LINK_HIDDEN",
        `${metrics.nav.count - metrics.nav.visibleCount} sidebar link(s) are not rendered visibly`,
        metrics.nav,
      );
    }
    if (!metrics.nav.reachable) {
      addFinding(
        "NAV_UNREACHABLE",
        "Sidebar navigation overflows without a scroll container",
        metrics.nav,
      );
    }
    if (combo.route.kind === "alias") {
      const expectedHash = `#${combo.route.resolvesTo}`;
      if (metrics.hash !== expectedHash) {
        addFinding(
          "ROUTE_REDIRECT",
          `Alias route stayed at "${metrics.hash}"`,
          { expected: expectedHash, actual: metrics.hash },
        );
      }
    }
    if (combo.route.kind === "not-found" && metrics.hash === "#/") {
      addFinding("ROUTE_NOT_FOUND", "Unknown route unexpectedly redirected home");
    }
    if (media?.id === "forced-colors") {
      const matched = await page.evaluate(
        () => matchMedia("(forced-colors: active)").matches,
      );
      if (!matched) {
        addFinding("MEDIA_EMULATION", "forced-colors media query did not activate");
      }
    }
    if (media?.id === "reduced-motion") {
      const matched = await page.evaluate(
        () => matchMedia("(prefers-reduced-motion: reduce)").matches,
      );
      if (!matched) {
        addFinding("MEDIA_EMULATION", "prefers-reduced-motion did not activate");
      }
    }

    return {
      id: combo.id,
      combo: {
        route: combo.route,
        locale: combo.locale,
        theme: combo.theme.id,
        viewport: combo.viewport.id,
      },
      media: media ? media.id : null,
      passed: findings.length === 0,
      findings,
      metrics: {
        h1: metrics.h1,
        lang: metrics.lang,
        colorScheme: metrics.colorScheme,
        screen: metrics.screen,
        overflow: metrics.overflow,
        nav: metrics.nav,
        calls: metrics.mock ? metrics.mock.calls.length : 0,
        commands: metrics.mock
          ? [...new Set(metrics.mock.calls.map((call) => call.cliCommand || call.command))]
          : [],
      },
    };
  } finally {
    page.removeListener("pageerror", onPageError);
    page.removeListener("console", onConsole);
  }
}

export async function runE2eScenarios({ browser, baseUrl }) {
  const results = [];
  const viewport = (id) => {
    const found = AUDIT_VIEWPORTS.find((item) => item.id === id);
    if (!found) {
      throw new Error(`Unknown viewport id: ${id}`);
    }
    return found;
  };

  async function scenario(name, options, body) {
    const { context, page, network } = await createAuditContext(browser, {
      baseUrl,
      locale: options.locale || "en",
      themeId: options.themeId || "dark",
      viewport: options.viewport,
      media: options.media,
    });
    const errors = [];
    const onPageError = (error) => {
      errors.push({
        type: "pageerror",
        message: error instanceof Error ? error.message : String(error),
      });
    };
    const onConsole = (message) => {
      if (message.type() === "error") {
        errors.push({ type: "console", message: message.text() });
      }
    };
    page.on("pageerror", onPageError);
    page.on("console", onConsole);
    const findings = [];
    const addFinding = (code, message, details = {}) => {
      findings.push({ code, message, details });
    };
    let details = {};
    try {
      details = (await body({ page, network, addFinding })) || {};
      for (const error of errors) {
        if (options.ignoreConsoleErrors && error.type === "console") {
          continue;
        }
        addFinding(
          error.type === "pageerror" ? "PAGE_ERROR" : "CONSOLE_ERROR",
          error.message,
        );
      }
      if (!options.allowBlockedNetwork && network.blocked.length > 0) {
        addFinding(
          "EXTERNAL_NETWORK",
          `Scenario triggered ${network.blocked.length} blocked request(s)`,
          { urls: network.blocked.slice(0, 5) },
        );
      }
      if (network.blockedWebSockets > 0) {
        addFinding("EXTERNAL_WEBSOCKET", "Scenario opened a WebSocket");
      }
      const unsupported = await page.evaluate(() =>
        window.__QA_MOCK__ ? window.__QA_MOCK__.snapshot().unsupported : [],
      );
      if (unsupported.length > 0) {
        addFinding(
          "UNSUPPORTED_MOCK_COMMAND",
          `Unsupported mock command(s): ${unsupported
            .map((item) =>
              item.cliCommand
                ? `${item.command}:${item.cliCommand}`
                : item.command,
            )
            .join(", ")}`,
          { unsupported },
        );
      }
    } catch (error) {
      addFinding(
        "SCENARIO_EXCEPTION",
        error instanceof Error ? error.message : String(error),
      );
    } finally {
      page.removeListener("pageerror", onPageError);
      page.removeListener("console", onConsole);
      await context.close();
    }
    results.push({
      name,
      passed: findings.length === 0,
      findings,
      details,
    });
  }

  const desktop = viewport("desktop-1440x900-dpr1");

  await scenario(
    "locale-switch-and-persistence",
    { viewport: desktop },
    async ({ page, addFinding }) => {
      await page.goto(`${baseUrl}/?qa=e2e-locale#/`, {
        waitUntil: "domcontentloaded",
      });
      await waitForRouteReady(page);
      const buttons = page.locator(".locale-switch .locale-option");
      if ((await buttons.count()) !== 3) {
        addFinding(
          "LOCALE_SWITCH_MISSING",
          `Expected 3 locale buttons, found ${await buttons.count()}`,
        );
      }
      const snapshots = {};
      for (const locale of ["ru", "zh", "en"]) {
        await page.locator(`.locale-switch .locale-option[lang="${locale}"]`).click();
        await page.waitForFunction(
          (expected) => document.documentElement.lang === expected,
          locale,
        );
        await page.waitForTimeout(50);
        snapshots[locale] = await page.evaluate(() => {
          const main = document.querySelector("#main-content");
          const text = main ? main.innerText : "";
          return {
            lang: document.documentElement.lang,
            stored: window.localStorage.getItem("lv24.locale"),
            cyrillic: /[\u0400-\u04FF]/.test(text),
            cjk: /[\u4e00-\u9fff]/.test(text),
            pressed: [...document.querySelectorAll(".locale-option")].find(
              (button) => button.getAttribute("aria-pressed") === "true",
            )?.getAttribute("lang"),
          };
        });
        if (snapshots[locale].stored !== locale) {
          addFinding(
            "LOCALE_NOT_PERSISTED",
            `Locale ${locale} was not persisted`,
            snapshots[locale],
          );
        }
        if (snapshots[locale].pressed !== locale) {
          addFinding(
            "LOCALE_BUTTON_STATE",
            `Locale button ${locale} is not marked pressed`,
            snapshots[locale],
          );
        }
      }
      if (!snapshots.ru.cyrillic) {
        addFinding("LOCALE_NOT_APPLIED", "Russian switch has no Cyrillic text");
      }
      if (!snapshots.zh.cjk) {
        addFinding("LOCALE_NOT_APPLIED", "Chinese switch has no CJK text");
      }
      await page.locator('.locale-switch .locale-option[lang="ru"]').click();
      await page.waitForFunction(() => document.documentElement.lang === "ru");
      await page.reload({ waitUntil: "domcontentloaded" });
      await waitForRouteReady(page);
      const persisted = await page.evaluate(() => ({
        lang: document.documentElement.lang,
        stored: window.localStorage.getItem("lv24.locale"),
      }));
      if (persisted.lang !== "ru" || persisted.stored !== "ru") {
        addFinding(
          "LOCALE_PERSISTENCE_RELOAD",
          "Chosen locale did not survive a reload",
          persisted,
        );
      }
      return { snapshots, persisted };
    },
  );

  await scenario(
    "navigation-primary-links",
    { viewport: desktop },
    async ({ page, addFinding }) => {
      await page.goto(`${baseUrl}/?qa=e2e-nav#/`, {
        waitUntil: "domcontentloaded",
      });
      await waitForRouteReady(page);
      const links = page.locator("nav.sidebar-nav a.sidebar-link");
      const count = await links.count();
      if (count !== EXPECTED_NAV_LINKS) {
        addFinding(
          "NAV_LINK_COUNT",
          `Expected ${EXPECTED_NAV_LINKS} links, found ${count}`,
        );
      }
      const targets = await links.evaluateAll((nodes) =>
        nodes.map((node) => ({
          href: node.getAttribute("href"),
          label: (node.textContent || "").trim(),
        })),
      );
      const visited = [];
      for (const target of targets) {
        if (!target.href) {
          addFinding("NAV_HREF_MISSING", `Nav link ${target.label} has no href`);
          continue;
        }
        await page
          .locator(`nav.sidebar-nav a.sidebar-link[href="${target.href}"]`)
          .click();
        await page.waitForFunction(
          (expected) => window.location.hash === expected,
          target.href,
        );
        await waitForRouteReady(page);
        const state = await page.evaluate(() => {
          const heading = document.querySelector("main h1, main h2, h1, h2");
          const active = document.querySelectorAll(
            "nav.sidebar-nav a.sidebar-link.active",
          );
          return {
            hash: window.location.hash,
            heading: heading ? heading.textContent.trim() : "",
            activeCount: active.length,
          };
        });
        visited.push({ ...target, ...state });
        if (!state.heading) {
          addFinding(
            "NAV_DESTINATION_EMPTY",
            `Destination ${target.href} has no heading`,
          );
        }
        if (state.activeCount !== 1) {
          addFinding(
            "ACTIVE_NAV_LINK_COUNT",
            `Destination ${target.href} has ${state.activeCount} active links`,
          );
        }
      }
      return { visited };
    },
  );

  await scenario(
    "reports-confirm-and-build",
    { viewport: desktop },
    async ({ page, addFinding }) => {
      await page.goto(`${baseUrl}/?qa=e2e-reports#/reports`, {
        waitUntil: "domcontentloaded",
      });
      await waitForRouteReady(page);
      const reportWeeklyCalls = () =>
        page.evaluate(() =>
          window.__QA_MOCK__.snapshot().calls.filter(
            (call) => call.cliCommand === "report_weekly",
          ).length,
        );
      const buildButton = page
        .getByRole("button", { name: "Build weekly", exact: true })
        .first();
      await buildButton.click();
      await page.locator("dialog.dialog[open]").waitFor();
      const callsBeforeCancel = await reportWeeklyCalls();
      if (callsBeforeCancel !== 0) {
        addFinding(
          "REPORT_WRITE_BEFORE_CONFIRM",
          "report_weekly was called before the confirmation",
        );
      }
      await page
        .locator("dialog.dialog[open]")
        .getByRole("button", { name: "Cancel", exact: true })
        .click();
      await page.waitForFunction(
        () => !document.querySelector("dialog.dialog[open]"),
      );
      if ((await reportWeeklyCalls()) !== 0) {
        addFinding(
          "REPORT_WRITE_AFTER_CANCEL",
          "report_weekly was called after cancelling the dialog",
        );
      }
      await buildButton.click();
      await page.locator("dialog.dialog[open]").waitFor();
      await page.locator("dialog.dialog[open] button.btn-primary").click();
      await page.waitForFunction(() =>
        (document.querySelector("#main-content")?.innerText || "").includes(
          "Demo weekly report",
        ),
      );
      const callsAfterConfirm = await reportWeeklyCalls();
      if (callsAfterConfirm !== 1) {
        addFinding(
          "REPORT_WRITE_COUNT",
          `Expected one report_weekly call after confirm, saw ${callsAfterConfirm}`,
        );
      }
      const rendered = await page.evaluate(() => {
        const text = document.querySelector("#main-content")?.innerText || "";
        return {
          hasHeadline: text.includes("Demo weekly report"),
          hasDigest: text.includes("Synthetic change attribution"),
          hasCwv: text.includes("/blog/{slug}"),
          hasDiff: text.includes("2026-11-24 - 2026-11-30") || text.includes("Previous week"),
        };
      });
      for (const [key, value] of Object.entries(rendered)) {
        if (!value) {
          addFinding("REPORT_RENDER_MISSING", `Report view is missing ${key}`);
        }
      }
      return { callsAfterConfirm, rendered };
    },
  );

  await scenario(
    "high-zoom-navigation",
    { viewport: viewport("zoom-200-640x360-dpr2") },
    async ({ page, addFinding }) => {
      await page.goto(`${baseUrl}/?qa=e2e-zoom#/`, {
        waitUntil: "domcontentloaded",
      });
      await waitForRouteReady(page);
      const nav = await page.evaluate(() => {
        const element = document.querySelector("nav.sidebar-nav");
        if (!element) {
          return null;
        }
        const style = getComputedStyle(element);
        return {
          links: element.querySelectorAll("a.sidebar-link").length,
          scrollHeight: element.scrollHeight,
          clientHeight: element.clientHeight,
          overflowY: style.overflowY,
          rootOverflow:
            document.documentElement.scrollWidth >
            document.documentElement.clientWidth + 1,
        };
      });
      if (!nav) {
        addFinding("NAV_MISSING", "Sidebar navigation is missing at 200% zoom");
      } else {
        if (nav.links !== EXPECTED_NAV_LINKS) {
          addFinding(
            "NAV_LINK_COUNT",
            `Expected ${EXPECTED_NAV_LINKS} links at 200% zoom, found ${nav.links}`,
          );
        }
        if (
          nav.scrollHeight > nav.clientHeight + 1 &&
          !["auto", "scroll"].includes(nav.overflowY)
        ) {
          addFinding(
            "NAV_UNREACHABLE",
            "Sidebar navigation is clipped without a scroll container at 200% zoom",
            nav,
          );
        }
        if (nav.rootOverflow) {
          addFinding(
            "HORIZONTAL_OVERFLOW",
            "Page overflows horizontally at 200% zoom",
            nav,
          );
        }
      }
      const lastLink = page.locator("nav.sidebar-nav a.sidebar-link").last();
      await lastLink.click();
      await page.waitForFunction(() => window.location.hash === "#/config");
      await waitForRouteReady(page);
      const destination = await page.evaluate(
        () => document.querySelector("main h1, main h2, h1, h2")?.textContent.trim() || "",
      );
      if (!destination) {
        addFinding("NAV_DESTINATION_EMPTY", "Configuration page has no heading");
      }
      return { nav, destination };
    },
  );

  await scenario(
    "skip-link-focus",
    { viewport: desktop },
    async ({ page, addFinding }) => {
      await page.goto(`${baseUrl}/?qa=e2e-skip#/`, {
        waitUntil: "domcontentloaded",
      });
      await waitForRouteReady(page);
      await page.keyboard.press("Tab");
      const focused = await page.evaluate(() => ({
        className:
          document.activeElement && typeof document.activeElement.className === "string"
            ? document.activeElement.className
            : "",
        text:
          document.activeElement && document.activeElement.textContent
            ? document.activeElement.textContent.trim()
            : "",
      }));
      if (!focused.className.includes("skip-link")) {
        addFinding(
          "SKIP_LINK_NOT_FIRST",
          "First Tab does not focus the skip link",
          focused,
        );
        return { focused };
      }
      await page.keyboard.press("Enter");
      const after = await page.evaluate(() => ({
        activeId: document.activeElement ? document.activeElement.id : "",
        hash: window.location.hash,
      }));
      if (after.activeId !== "main-content" || after.hash !== "#/") {
        addFinding(
          "SKIP_LINK_TARGET",
          "Skip link did not focus main content without changing the route",
          after,
        );
      }
      return { focused, after };
    },
  );

  await scenario(
    "system-theme-live-switch",
    { viewport: desktop, themeId: "dark" },
    async ({ page, addFinding }) => {
      await page.goto(`${baseUrl}/?qa=e2e-theme#/`, {
        waitUntil: "domcontentloaded",
      });
      await waitForRouteReady(page);
      const readTheme = () =>
        page.evaluate(() => {
          const rootStyle = getComputedStyle(document.documentElement);
          return {
            colorScheme: (rootStyle.colorScheme || "").trim(),
            canvas: rootStyle.getPropertyValue("--canvas").trim(),
            bodyBackground: getComputedStyle(document.body).backgroundColor,
          };
        });
      const dark = await readTheme();
      await page.emulateMedia({ colorScheme: "light" });
      await page.waitForFunction(
        () => document.documentElement.lang === "en" &&
          getComputedStyle(document.documentElement).colorScheme.trim() === "light",
      );
      const light = await readTheme();
      const darkTheme = AUDIT_THEMES.find((item) => item.id === "dark");
      const lightTheme = AUDIT_THEMES.find((item) => item.id === "light");
      if (
        dark.colorScheme !== "dark" ||
        dark.canvas.toLowerCase() !== darkTheme.canvas ||
        dark.bodyBackground !== hexToRgbString(darkTheme.canvas)
      ) {
        addFinding("THEME_DARK_MISMATCH", "Dark theme tokens/background mismatch", dark);
      }
      if (
        light.colorScheme !== "light" ||
        light.canvas.toLowerCase() !== lightTheme.canvas ||
        light.bodyBackground !== hexToRgbString(lightTheme.canvas)
      ) {
        addFinding("THEME_LIGHT_MISMATCH", "Light theme tokens/background mismatch", light);
      }
      return { dark, light };
    },
  );

  await scenario(
    "command-palette-keyboard-and-filter",
    { viewport: desktop },
    async ({ page, addFinding }) => {
      await page.goto(`${baseUrl}/?qa=e2e-command-palette#/`, {
        waitUntil: "domcontentloaded",
      });
      await waitForRouteReady(page);
      const dialog = page.locator('[data-testid="command-palette-dialog"]');
      const input = page.locator('[data-testid="command-palette-input"]');
      const trigger = page.locator('[data-testid="command-palette-trigger"]');
      const readState = () =>
        page.evaluate(() => {
          const dialogElement = document.querySelector(
            '[data-testid="command-palette-dialog"]',
          );
          const inputElement = document.querySelector(
            '[data-testid="command-palette-input"]',
          );
          const options = [
            ...document.querySelectorAll(
              '[data-testid="command-palette-results"] [role="option"]',
            ),
          ];
          const active = options.find(
            (option) => option.getAttribute("aria-selected") === "true",
          );
          const activeDescendant =
            inputElement?.getAttribute("aria-activedescendant") || null;
          return {
            open: Boolean(
              dialogElement && dialogElement.hasAttribute("open"),
            ),
            activeTestId:
              document.activeElement?.getAttribute("data-testid") ||
              document.activeElement?.tagName ||
              "",
            optionCount: options.length,
            labels: options.map(
              (option) =>
                option
                  .querySelector(".command-option-label")
                  ?.textContent?.trim() || "",
            ),
            activeLabel:
              active
                ?.querySelector(".command-option-label")
                ?.textContent?.trim() || null,
            activeDescendantMatches: Boolean(
              active && activeDescendant === active.id,
            ),
            emptyVisible: Boolean(document.querySelector(".command-empty")),
            hash: window.location.hash,
          };
        });

      await trigger.click();
      await dialog.waitFor({ state: "visible" });
      await page.waitForFunction(
        () =>
          document.activeElement?.getAttribute("data-testid") ===
          "command-palette-input",
      );
      const opened = await readState();
      if (!opened.open) {
        addFinding("COMMAND_PALETTE_NOT_OPEN", "Trigger did not open the palette");
      }
      if (opened.activeTestId !== "command-palette-input") {
        addFinding(
          "COMMAND_PALETTE_FOCUS",
          "Search input was not focused on open",
          opened,
        );
      }
      if (opened.optionCount !== EXPECTED_NAV_LINKS) {
        addFinding(
          "COMMAND_PALETTE_OPTION_COUNT",
          `Expected ${EXPECTED_NAV_LINKS} navigation options, found ${opened.optionCount}`,
          opened,
        );
      }

      await page.keyboard.press("Escape");
      await page.waitForFunction(
        () =>
          !document
            .querySelector('[data-testid="command-palette-dialog"]')
            ?.hasAttribute("open"),
      );

      await page.keyboard.press("Control+k");
      await dialog.waitFor({ state: "visible" });
      await input.fill("reports");
      await page.waitForFunction(
        () =>
          document.querySelectorAll(
            '[data-testid="command-palette-results"] [role="option"]',
          ).length === 1,
      );
      const filtered = await readState();
      if (
        filtered.labels[0] !== "Reports" ||
        filtered.activeLabel !== "Reports" ||
        !filtered.activeDescendantMatches
      ) {
        addFinding(
          "COMMAND_PALETTE_FILTER",
          "Filtering did not select the Reports option",
          filtered,
        );
      }
      await page.keyboard.press("Enter");
      await page.waitForFunction(
        () =>
          window.location.hash === "#/reports" &&
          !document
            .querySelector('[data-testid="command-palette-dialog"]')
            ?.hasAttribute("open"),
      );

      await page.keyboard.press("Control+k");
      await dialog.waitFor({ state: "visible" });
      await page.waitForFunction(
        () =>
          document.activeElement?.getAttribute("data-testid") ===
          "command-palette-input",
      );
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowUp");
      const navigated = await readState();
      if (
        navigated.activeLabel !== "Portfolio" ||
        !navigated.activeDescendantMatches
      ) {
        addFinding(
          "COMMAND_PALETTE_ARROW_SELECTION",
          "Arrow keys did not move the active option to Portfolio",
          navigated,
        );
      }
      await page.keyboard.press("Enter");
      await page.waitForFunction(
        () =>
          window.location.hash === "#/portfolio" &&
          !document
            .querySelector('[data-testid="command-palette-dialog"]')
            ?.hasAttribute("open"),
      );
      await waitForRouteReady(page);

      await page.keyboard.press("Control+k");
      await dialog.waitFor({ state: "visible" });
      await input.fill("zzzz-no-match");
      await page.waitForFunction(() =>
        Boolean(document.querySelector(".command-empty")),
      );
      const empty = await readState();
      if (empty.optionCount !== 0 || !empty.emptyVisible) {
        addFinding(
          "COMMAND_PALETTE_EMPTY",
          "No-match query did not render the empty state",
          empty,
        );
      }
      await page.keyboard.press("Enter");
      await page.waitForTimeout(80);
      const afterEnter = await readState();
      if (!afterEnter.open || afterEnter.hash !== "#/portfolio") {
        addFinding(
          "COMMAND_PALETTE_EMPTY_ENTER",
          "Enter on the empty state navigated away or closed the dialog",
          afterEnter,
        );
      }
      await page.keyboard.press("Escape");
      await page.waitForFunction(
        () =>
          !document
            .querySelector('[data-testid="command-palette-dialog"]')
            ?.hasAttribute("open"),
      );

      return {
        opened,
        filtered,
        navigated,
        empty,
        finalHash: (
          await readState()
        ).hash,
      };
    },
  );

  await scenario(
    "manual-theme-selector-persistence",
    { viewport: desktop, themeId: "dark" },
    async ({ page, addFinding }) => {
      await page.goto(`${baseUrl}/?qa=e2e-manual-theme#/`, {
        waitUntil: "domcontentloaded",
      });
      await waitForRouteReady(page);
      const picker = page.locator('[data-testid="theme-picker"]');
      const read = () =>
        page.evaluate(() => {
          const root = document.documentElement;
          const style = getComputedStyle(root);
          const select = document.querySelector('[data-testid="theme-picker"]');
          return {
            dataTheme: root.getAttribute("data-theme"),
            colorScheme: (style.colorScheme || "").trim(),
            canvas: style.getPropertyValue("--canvas").trim().toLowerCase(),
            bodyBackground: getComputedStyle(document.body).backgroundColor,
            stored: window.localStorage.getItem("lv24.theme"),
            value: select instanceof HTMLSelectElement ? select.value : null,
          };
        });
      const verify = (state, label, appliedThemeId, expectedStored) => {
        const theme = AUDIT_THEMES.find((item) => item.id === appliedThemeId);
        if (!theme) {
          throw new Error(`Unknown applied theme: ${appliedThemeId}`);
        }
        const expectedDataTheme =
          expectedStored === "system" ? null : expectedStored;
        if (state.dataTheme !== expectedDataTheme) {
          addFinding(
            "THEME_DATA_ATTRIBUTE",
            `${label}: data-theme is ${JSON.stringify(state.dataTheme)}`,
            { state, expected: expectedDataTheme },
          );
        }
        if (state.colorScheme !== theme.colorScheme) {
          addFinding(
            "THEME_COLOR_SCHEME",
            `${label}: color-scheme is "${state.colorScheme}"`,
            { state, expected: theme.colorScheme },
          );
        }
        if (state.canvas !== theme.canvas) {
          addFinding(
            "THEME_CANVAS_TOKEN",
            `${label}: --canvas is "${state.canvas}"`,
            { state, expected: theme.canvas },
          );
        }
        const expectedBackground = hexToRgbString(theme.canvas);
        if (state.bodyBackground !== expectedBackground) {
          addFinding(
            "THEME_BODY_BACKGROUND",
            `${label}: body background is "${state.bodyBackground}"`,
            { state, expected: expectedBackground },
          );
        }
        if (state.stored !== expectedStored) {
          addFinding(
            "THEME_PERSISTENCE",
            `${label}: localStorage theme is ${JSON.stringify(state.stored)}`,
            { state, expected: expectedStored },
          );
        }
        if (state.value !== expectedStored) {
          addFinding(
            "THEME_SELECT_VALUE",
            `${label}: theme selector value is ${JSON.stringify(state.value)}`,
            { state, expected: expectedStored },
          );
        }
      };

      const initial = await read();
      verify(initial, "initial system dark", "dark", "system");

      await picker.selectOption("light");
      await page.waitForFunction(
        () =>
          document.documentElement.dataset.theme === "light" &&
          getComputedStyle(document.documentElement).colorScheme.trim() ===
            "light",
      );
      const lightOverride = await read();
      verify(lightOverride, "manual light", "light", "light");

      await page.emulateMedia({ colorScheme: "dark" });
      await page.waitForTimeout(80);
      const lightUnderSystemDark = await read();
      verify(
        lightUnderSystemDark,
        "manual light under system dark",
        "light",
        "light",
      );

      await page.reload({ waitUntil: "domcontentloaded" });
      await waitForRouteReady(page);
      const persisted = await read();
      verify(persisted, "manual light after reload", "light", "light");

      await page.emulateMedia({ colorScheme: "light" });
      await picker.selectOption("dark");
      await page.waitForFunction(
        () =>
          document.documentElement.dataset.theme === "dark" &&
          getComputedStyle(document.documentElement).colorScheme.trim() ===
            "dark",
      );
      const darkOverride = await read();
      verify(darkOverride, "manual dark under system light", "dark", "dark");

      await picker.selectOption("system");
      await page.waitForFunction(
        () =>
          document.documentElement.getAttribute("data-theme") === null &&
          getComputedStyle(document.documentElement).colorScheme.trim() ===
            "light",
      );
      const systemLight = await read();
      verify(systemLight, "system light", "light", "system");

      await page.emulateMedia({ colorScheme: "dark" });
      await page.waitForFunction(
        () =>
          getComputedStyle(document.documentElement).colorScheme.trim() ===
            "dark" &&
          document.documentElement.getAttribute("data-theme") === null,
      );
      const systemDark = await read();
      verify(systemDark, "system dark live switch", "dark", "system");

      return {
        initial,
        lightOverride,
        lightUnderSystemDark,
        persisted,
        darkOverride,
        systemLight,
        systemDark,
      };
    },
  );

  await scenario(
    "external-network-canary",
    {
      viewport: desktop,
      allowBlockedNetwork: true,
      ignoreConsoleErrors: true,
    },
    async ({ page, network, addFinding }) => {
      await page.goto(`${baseUrl}/?qa=e2e-canary#/`, {
        waitUntil: "domcontentloaded",
      });
      await waitForRouteReady(page);
      const canaryUrl = "https://provider.invalid/qa-canary";
      const outcome = await page.evaluate(async (url) => {
        try {
          await fetch(url);
          return { blocked: false };
        } catch (error) {
          return { blocked: true, message: String(error) };
        }
      }, canaryUrl);
      if (!outcome.blocked) {
        addFinding(
          "EXTERNAL_CANARY_NOT_BLOCKED",
          "A non-local fetch was not blocked by the harness",
          outcome,
        );
      }
      if (!network.blocked.some((url) => url === canaryUrl)) {
        addFinding(
          "EXTERNAL_CANARY_NOT_RECORDED",
          "Blocked canary request was not recorded",
          { blocked: network.blocked },
        );
      }
      return { outcome, blocked: network.blocked };
    },
  );

  return results;
}
