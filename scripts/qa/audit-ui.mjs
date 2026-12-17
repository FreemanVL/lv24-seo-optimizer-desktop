#!/usr/bin/env node
/**
 * Browser visual/E2E audit harness for the LV24 SEO desktop webview.
 *
 * Runs offline against a temporary production bundle with a synthetic Tauri
 * IPC mock, blocks all non-local network traffic, and audits every route across
 * themes, viewport/DPI profiles and locales.
 *
 * Usage:
 *   node scripts/qa/audit-ui.mjs --report docs/qa/2026-12-17-ui-audit.json
 *   node scripts/qa/audit-ui.mjs --route dashboard --locale ru --theme light
 *   node scripts/qa/audit-ui.mjs --screenshots <dir> --viewport desktop-1440x900-dpr1
 */
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import {
  AUDIT_LOCALES,
  AUDIT_MEDIA_SCENARIOS,
  AUDIT_ROUTES,
  AUDIT_THEMES,
  AUDIT_VIEWPORTS,
  buildAuditMatrix,
} from "./ui-audit-matrix.mjs";
import {
  auditRoute,
  createAuditContext,
  launchAuditBrowser,
  loadPlaywright,
  runE2eScenarios,
  startAuditRuntime,
} from "./ui-harness.mjs";

function usage() {
  return `Usage: node scripts/qa/audit-ui.mjs [options]

Options:
  --report <file>       Write a compact JSON report
  --base-url <url>      Audit an already running local server instead of building
  --screenshots <dir>   Save full-page PNG screenshots for audited routes
  --concurrency <n>     Parallel browser contexts (default: 4)
  --route <id>          Restrict to a route id (repeatable)
  --theme <id>          Restrict to dark|light (repeatable)
  --viewport <id>       Restrict to a viewport id (repeatable)
  --locale <id>         Restrict to en|ru|zh (repeatable)
  --include-audits      Include every per-audit result in the JSON report
  --no-media            Skip forced-colors/reduced-motion scenario audits
  --no-scenarios        Skip interactive E2E scenarios
  --help                Show this help

Route ids: ${AUDIT_ROUTES.map((route) => route.id).join(", ")}
Viewport ids: ${AUDIT_VIEWPORTS.map((viewport) => viewport.id).join(", ")}
`;
}

function parseArgs(argv) {
  const options = {
    report: null,
    baseUrl: null,
    screenshots: null,
    concurrency: 4,
    routes: [],
    themes: [],
    viewports: [],
    locales: [],
    includeAudits: false,
    noMedia: false,
    noScenarios: false,
    help: false,
  };
  const takeValue = (index, flag) => {
    const value = argv[index + 1];
    if (value === undefined || value.startsWith("--")) {
      throw new Error(`Missing value for ${flag}`);
    }
    return value;
  };
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    switch (token) {
      case "--help":
      case "-h":
        options.help = true;
        break;
      case "--report":
        options.report = takeValue(index, token);
        index += 1;
        break;
      case "--base-url":
        options.baseUrl = takeValue(index, token);
        index += 1;
        break;
      case "--screenshots":
        options.screenshots = takeValue(index, token);
        index += 1;
        break;
      case "--concurrency": {
        const raw = takeValue(index, token);
        index += 1;
        const value = Number(raw);
        if (!Number.isInteger(value) || value < 1 || value > 16) {
          throw new Error("--concurrency must be an integer between 1 and 16");
        }
        options.concurrency = value;
        break;
      }
      case "--route":
        options.routes.push(takeValue(index, token));
        index += 1;
        break;
      case "--theme":
        options.themes.push(takeValue(index, token));
        index += 1;
        break;
      case "--viewport":
        options.viewports.push(takeValue(index, token));
        index += 1;
        break;
      case "--locale":
        options.locales.push(takeValue(index, token));
        index += 1;
        break;
      case "--include-audits":
        options.includeAudits = true;
        break;
      case "--no-media":
        options.noMedia = true;
        break;
      case "--no-scenarios":
        options.noScenarios = true;
        break;
      default:
        throw new Error(`Unknown option: ${token}`);
    }
  }
  return options;
}

function validateFilter(name, requested, known) {
  if (!requested || requested.length === 0) {
    return;
  }
  const allowed = new Set(known);
  for (const value of requested) {
    if (!allowed.has(value)) {
      throw new Error(
        `Unknown --${name} value "${value}". Valid values: ${known.join(", ")}`,
      );
    }
  }
}

async function runWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let nextIndex = 0;
  async function runWorker() {
    while (true) {
      const index = nextIndex;
      nextIndex += 1;
      if (index >= items.length) {
        return;
      }
      results[index] = await worker(items[index], index);
    }
  }
  const workers = Array.from(
    { length: Math.max(1, Math.min(limit, items.length)) },
    () => runWorker(),
  );
  await Promise.all(workers);
  return results;
}

function groupByContext(combos) {
  const groups = new Map();
  for (const combo of combos) {
    const key = `${combo.locale}|${combo.theme.id}|${combo.viewport.id}`;
    if (!groups.has(key)) {
      groups.set(key, {
        locale: combo.locale,
        theme: combo.theme,
        viewport: combo.viewport,
        combos: [],
      });
    }
    groups.get(key).combos.push(combo);
  }
  return [...groups.values()];
}

function summarizeFindings(findings) {
  const byCode = {};
  for (const finding of findings) {
    byCode[finding.code] = (byCode[finding.code] || 0) + 1;
  }
  return byCode;
}

function routeSummary(failedAudits) {
  return AUDIT_ROUTES.map((route) => {
    const failures = failedAudits.filter((audit) => audit.combo.route.id === route.id);
    const codes = {};
    for (const audit of failures) {
      for (const finding of audit.findings) {
        codes[finding.code] = (codes[finding.code] || 0) + 1;
      }
    }
    return {
      id: route.id,
      path: route.path,
      failedAudits: failures.length,
      codes,
    };
  });
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(usage());
    return 0;
  }
  validateFilter(
    "route",
    options.routes,
    AUDIT_ROUTES.map((route) => route.id),
  );
  validateFilter(
    "theme",
    options.themes,
    AUDIT_THEMES.map((theme) => theme.id),
  );
  validateFilter(
    "viewport",
    options.viewports,
    AUDIT_VIEWPORTS.map((viewport) => viewport.id),
  );
  validateFilter("locale", options.locales, AUDIT_LOCALES);

  const filters = {
    routes: options.routes,
    themes: options.themes,
    viewports: options.viewports,
    locales: options.locales,
  };
  const matrix = buildAuditMatrix(filters);
  const groups = groupByContext(matrix);
  const mediaGroups = [];

  if (!options.noMedia) {
    const locales = options.locales.length ? options.locales : AUDIT_LOCALES;
    const routes = options.routes.length
      ? AUDIT_ROUTES.filter((route) => options.routes.includes(route.id))
      : AUDIT_ROUTES;
    const desktop =
      AUDIT_VIEWPORTS.find((viewport) => viewport.id === "desktop-1440x900-dpr1") ||
      AUDIT_VIEWPORTS[0];
    const dark = AUDIT_THEMES.find((theme) => theme.id === "dark") || AUDIT_THEMES[0];
    for (const locale of locales) {
      for (const media of AUDIT_MEDIA_SCENARIOS) {
        mediaGroups.push({
          locale,
          media,
          combos: routes.map((route) => ({
            id: `${locale}--${dark.id}--${desktop.id}--${route.id}`,
            locale,
            theme: dark,
            viewport: desktop,
            route,
          })),
        });
      }
    }
  }

  const screenshotsDir = options.screenshots
    ? resolve(options.screenshots)
    : null;
  if (screenshotsDir) {
    await mkdir(screenshotsDir, { recursive: true });
  }

  let runtime;
  let browser;
  const allResults = [];
  const mediaResults = [];
  let scenarios = [];
  try {
    runtime = await startAuditRuntime({ baseUrl: options.baseUrl });
    const playwright = await loadPlaywright();
    browser = await launchAuditBrowser(playwright);

    const groupResults = await runWithConcurrency(
      groups,
      options.concurrency,
      async (group) => {
        const { context, page, network } = await createAuditContext(browser, {
          baseUrl: runtime.baseUrl,
          locale: group.locale,
          themeId: group.theme.id,
          viewport: group.viewport,
        });
        const results = [];
        try {
          for (const combo of group.combos) {
            try {
              const result = await auditRoute({
                page,
                baseUrl: runtime.baseUrl,
                combo,
                network,
                screenshotsDir,
              });
              results.push(result);
            } catch (error) {
              results.push({
                id: combo.id,
                combo: {
                  route: combo.route,
                  locale: combo.locale,
                  theme: combo.theme.id,
                  viewport: combo.viewport.id,
                },
                passed: false,
                findings: [
                  {
                    code: "AUDIT_EXCEPTION",
                    route: combo.route.id,
                    routePath: combo.route.path,
                    locale: combo.locale,
                    theme: combo.theme.id,
                    viewport: combo.viewport.id,
                    message:
                      error instanceof Error ? error.message : String(error),
                  },
                ],
                metrics: {},
              });
            }
          }
        } finally {
          await context.close();
        }
        return results;
      },
    );
    for (const group of groupResults) {
      allResults.push(...group);
    }

    if (mediaGroups.length > 0) {
      const mediaGroupResults = await runWithConcurrency(
        mediaGroups,
        options.concurrency,
        async (group) => {
          const { context, page, network } = await createAuditContext(browser, {
            baseUrl: runtime.baseUrl,
            locale: group.locale,
            themeId: "dark",
            viewport: group.combos[0].viewport,
            media: group.media,
          });
          const results = [];
          try {
            for (const combo of group.combos) {
              try {
                const result = await auditRoute({
                  page,
                  baseUrl: runtime.baseUrl,
                  combo,
                  network,
                  screenshotsDir,
                  media: group.media,
                  checkTheme: group.media.id !== "forced-colors",
                });
                results.push({
                  ...result,
                  id: `${result.id}--media-${group.media.id}`,
                  media: group.media.id,
                });
              } catch (error) {
                results.push({
                  id: `${combo.id}--media-${group.media.id}`,
                  combo: {
                    route: combo.route,
                    locale: combo.locale,
                    theme: combo.theme.id,
                    viewport: combo.viewport.id,
                  },
                  media: group.media.id,
                  passed: false,
                  findings: [
                    {
                      code: "AUDIT_EXCEPTION",
                      route: combo.route.id,
                      routePath: combo.route.path,
                      locale: combo.locale,
                      theme: combo.theme.id,
                      viewport: combo.viewport.id,
                      media: group.media.id,
                      message:
                        error instanceof Error ? error.message : String(error),
                    },
                  ],
                  metrics: {},
                });
              }
            }
          } finally {
            await context.close();
          }
          return results;
        },
      );
      for (const group of mediaGroupResults) {
        mediaResults.push(...group);
      }
    }

    if (!options.noScenarios) {
      scenarios = await runE2eScenarios({
        browser,
        baseUrl: runtime.baseUrl,
      });
    }
  } finally {
    if (browser) {
      await browser.close();
    }
    if (runtime) {
      await runtime.close();
    }
  }

  const failedAudits = allResults.filter((result) => !result.passed);
  const failedMedia = mediaResults.filter((result) => !result.passed);
  const failedScenarios = scenarios.filter((scenario) => !scenario.passed);
  const findings = [
    ...failedAudits.flatMap((result) => result.findings),
    ...failedMedia.flatMap((result) => result.findings),
    ...failedScenarios.flatMap((scenario) =>
      scenario.findings.map((finding) => ({
        scenario: scenario.name,
        ...finding,
      })),
    ),
  ];
  const commands = new Set();
  for (const result of [...allResults, ...mediaResults]) {
    for (const command of result.metrics?.commands || []) {
      commands.add(command);
    }
  }

  const report = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    harness: "scripts/qa/audit-ui.mjs",
    environment: {
      node: process.version,
      platform: process.platform,
      arch: process.arch,
      chromium: browser ? browser.version() : null,
    },
    safety: {
      fixtures: "scripts/qa/mock-fixtures.mjs (synthetic demo.example only)",
      ipc: "browser Tauri mock; no shell, filesystem, provider or network calls",
      network: "Playwright route blocks every non-localhost request and WebSocket",
      rendering: "headless Chromium with --disable-gpu",
    },
    scope: {
      routes: AUDIT_ROUTES.filter((route) =>
        options.routes.length ? options.routes.includes(route.id) : true,
      ).map((route) => ({ id: route.id, path: route.path, kind: route.kind })),
      themes: AUDIT_THEMES.filter((theme) =>
        options.themes.length ? options.themes.includes(theme.id) : true,
      ).map((theme) => theme.id),
      viewports: AUDIT_VIEWPORTS.filter((viewport) =>
        options.viewports.length
          ? options.viewports.includes(viewport.id)
          : true,
      ).map((viewport) => ({
        id: viewport.id,
        width: viewport.width,
        height: viewport.height,
        deviceScaleFactor: viewport.deviceScaleFactor,
        ...(viewport.zoom ? { zoom: viewport.zoom } : {}),
      })),
      locales: options.locales.length ? options.locales : AUDIT_LOCALES,
      totalAudits: allResults.length,
      mediaScenarios: AUDIT_MEDIA_SCENARIOS.map((item) => item.id),
      mediaAudits: mediaResults.length,
      e2eScenarios: scenarios.map((scenario) => scenario.name),
    },
    summary: {
      auditsTotal: allResults.length,
      auditsPassed: allResults.length - failedAudits.length,
      auditsFailed: failedAudits.length,
      mediaTotal: mediaResults.length,
      mediaPassed: mediaResults.length - failedMedia.length,
      mediaFailed: failedMedia.length,
      scenariosTotal: scenarios.length,
      scenariosPassed: scenarios.length - failedScenarios.length,
      scenariosFailed: failedScenarios.length,
      findingsTotal: findings.length,
      findingsByCode: summarizeFindings(findings),
    },
    commandCoverage: {
      mockedCommandsCalled: [...commands].sort(),
      unsupportedCommands: [
        ...new Set(
          failedAudits
            .flatMap((result) =>
              result.findings
                .filter((finding) => finding.code === "UNSUPPORTED_MOCK_COMMAND")
                .flatMap((finding) =>
                  (finding.details?.unsupported || []).map((item) =>
                    item.cliCommand
                      ? `${item.command}:${item.cliCommand}`
                      : item.command,
                  ),
                ),
            )
            .concat(
              failedMedia.flatMap((result) =>
                result.findings
                  .filter((finding) => finding.code === "UNSUPPORTED_MOCK_COMMAND")
                  .flatMap((finding) =>
                    (finding.details?.unsupported || []).map((item) =>
                      item.cliCommand
                        ? `${item.command}:${item.cliCommand}`
                        : item.command,
                    ),
                  ),
              ),
            ),
        ),
      ].sort(),
    },
    routes: routeSummary(failedAudits),
    findings,
    media: {
      total: mediaResults.length,
      passed: mediaResults.length - failedMedia.length,
      failed: failedMedia.length,
    },
    scenarios,
    ...(options.includeAudits
      ? {
          audits: allResults.map((result) => ({
            id: result.id,
            combo: result.combo,
            passed: result.passed,
            findings: result.findings,
            metrics: result.metrics,
          })),
          mediaAudits: mediaResults.map((result) => ({
            id: result.id,
            combo: result.combo,
            media: result.media,
            passed: result.passed,
            findings: result.findings,
          })),
        }
      : {}),
  };

  if (options.report) {
    const reportPath = resolve(options.report);
    await mkdir(dirname(reportPath), { recursive: true });
    await writeFile(reportPath, JSON.stringify(report, null, 2) + "\n", "utf8");
  }

  process.stdout.write(
    [
      `UI audit: ${report.summary.auditsPassed}/${report.summary.auditsTotal} matrix audits passed; ` +
        `${report.summary.mediaPassed}/${report.summary.mediaTotal} media audits passed; ` +
        `${report.summary.scenariosPassed}/${report.summary.scenariosTotal} E2E scenarios passed.`,
      `Findings: ${report.summary.findingsTotal} ${JSON.stringify(report.summary.findingsByCode)}`,
    ].join("\n") + "\n",
  );
  if (findings.length > 0) {
    const limit = 30;
    for (const finding of findings.slice(0, limit)) {
      const context = finding.scenario
        ? `scenario=${finding.scenario}`
        : [
            finding.route,
            finding.locale,
            finding.theme,
            finding.viewport,
            finding.media ? `media=${finding.media}` : null,
          ]
            .filter(Boolean)
            .join("/");
      process.stdout.write(
        `  - ${finding.code} [${context}] ${finding.message}\n`,
      );
    }
    if (findings.length > limit) {
      process.stdout.write(`  ... ${findings.length - limit} more finding(s)\n`);
    }
  }
  if (options.report) {
    process.stdout.write(`Report: ${resolve(options.report)}\n`);
  }
  return findings.length === 0 ? 0 : 1;
}

main()
  .then((code) => {
    process.exitCode = code;
  })
  .catch((error) => {
    process.stderr.write(
      `${error instanceof Error ? error.stack || error.message : String(error)}\n`,
    );
    process.exitCode = 2;
  });
