# Browser visual/E2E QA harness

Offline QA tooling for the desktop webview. It renders the **production web
bundle** in headless Chromium with a synthetic Tauri IPC bridge and audits every
route across system themes, viewport/DPI profiles and locales.

Scope and ownership: this directory and `scripts/qa/` only. The harness does
not edit `src/`, shared global CSS, Rust code, contracts or the release workflow.

## Safety contract

- **No live provider calls and no secrets.** Fixtures use only reserved
  `.example` hosts, `C:\QA\...` paths and fixed 2026-12 demo timestamps.
  `auth_status` reports no stored credentials; no real token, cookie, customer
  payload or local user path is present.
- **No real desktop shell.** `scripts/qa/mock-bridge.mjs` installs
  `window.__TAURI_INTERNALS__.invoke` before the app loads. It answers the
  allow-listed shell/CLI commands with fixture data and never spawns a process,
  opens a socket, reads/writes a real file or touches the OS keychain.
- **Unknown commands fail loudly.** Any Tauri command or CLI command without a
  fixture is recorded in `window.__QA_MOCK__.unsupported`; the audit emits
  `UNSUPPORTED_MOCK_COMMAND` instead of silently fabricating success.
- **Network isolation.** Playwright aborts every non-localhost request and
  WebSocket. `external-network-canary` proves a fetch to
  `https://provider.invalid/qa-canary` is blocked and recorded.
- **No GPU.** Chromium runs headless with `--disable-gpu` and
  `--disable-accelerated-2d-canvas`.
- **No extra spend.** No paid service, hosted runner, telemetry or package is
  required. Playwright is not added to `package.json`; see "Running" below.

This harness verifies the webview/UI shell. It does **not** exercise the Rust
authorization boundary, real `lv24-seo` engine output, provider semantics,
updater signatures or OS-level egress isolation.

## Files

| File | Responsibility |
|---|---|
| `scripts/qa/ui-audit-matrix.mjs` | Routes, themes, viewport/DPI profiles, locales, media scenarios, matrix builder, contrast math |
| `scripts/qa/mock-fixtures.mjs` | Synthetic IPC payloads for every route's load path |
| `scripts/qa/mock-bridge.mjs` | Self-contained browser Tauri IPC mock injected via `addInitScript` |
| `scripts/qa/ui-harness.mjs` | Temporary production build, localhost static server, Chromium launch, context isolation, per-page checks, E2E scenarios |
| `scripts/qa/audit-ui.mjs` | CLI: matrix + media + scenarios, compact JSON report, exit codes |
| `scripts/qa/ui-audit-matrix.test.mjs` | Unit tests: route/nav source coverage, axes, CSS theme sync, contrast, matrix uniqueness |
| `scripts/qa/mock-bridge.test.mjs` | Unit tests: fixture safety, cloneability, bridge dispatch, write stubs, unsupported-command logging |
| `docs/qa/*.md`, `docs/qa/*.json` | QA runbook and recorded audit reports |

## Audit matrix

`buildAuditMatrix()` is the cross-product of:

- **Routes (14):** the 12 `ROUTES` screens, `/dashboard` alias redirect and the
  unknown-route `*` screen. `ui-audit-matrix.test.mjs` fails if `routes.ts`,
  `router.tsx` or the primary navigation count drift from the matrix.
- **Themes (2):** `dark` (default tokens, `--canvas: #15161a`) and `light`
  (`@media (prefers-color-scheme: light)`, `--canvas: #f7f7f9`).
- **Viewport/DPI profiles (6):**
  - Desktop 1440x900 @1x
  - Desktop 1920x1080 physical @150% (1280x720 CSS @1.5x)
  - HiDPI 1280x800 @2x
  - Tablet 768x1024 @2x
  - Mobile 390x844 @3x
  - 200% zoom equivalent 640x360 @2x
- **Locales (3):** `en`, `ru`, `zh`.

Full matrix: `14 x 2 x 6 x 3 = 504` page audits. Each route is opened with a
unique query string so every audit is a fresh document (no store or mock-log
leak between routes).

Additional rendered-media sweeps (all 14 routes x 3 locales x 2 scenarios = 84
audits): `forced-colors: active` and `prefers-reduced-motion: reduce` at the
desktop dark profile.

## Checks per audited page

- page errors / console errors;
- blocked non-local requests or WebSockets;
- unsupported mock IPC commands;
- non-empty main content and a visible `h1`/`h2`;
- `html[lang]` matches the requested locale; Russian/CJK main text proves the
  locale is actually applied;
- no visible raw i18n message keys;
- rendered theme checks: `color-scheme`, computed `--canvas`, painted body
  background, WCAG AA text token pairs (>= 4.5:1) and non-text pairs (>= 3:1);
- no horizontal root/body overflow;
- 11 sidebar links exist, are visible, the active link matches the route, and
  the nav is scroll-reachable if its content exceeds the viewport (high zoom);
- `/dashboard` redirects to `/`; unknown paths remain on the 404 screen;
- forced-colors / reduced-motion media query activation in media sweeps.

## Interactive E2E scenarios

1. `locale-switch-and-persistence` — EN/RU/ZH switch, `html[lang]`,
   `localStorage`, `aria-pressed`, Cyrillic/CJK content, reload persistence.
2. `navigation-primary-links` — clicks all 11 primary links and verifies the
   hash, non-empty heading and exactly one active link.
3. `reports-confirm-and-build` — Build weekly opens a confirmation dialog;
   Cancel makes no `report_weekly` call; confirming calls it exactly once and
   renders the synthetic report headline, digest, CWV and diff cards.
4. `high-zoom-navigation` — 640x360 @2x: nav is scroll-reachable, no horizontal
   overflow, and the last nav item still opens Configuration.
5. `skip-link-focus` — first Tab focuses the skip link; Enter focuses
   `#main-content` without breaking the hash route.
6. `system-theme-live-switch` - emulating light mode swaps `color-scheme`,
   `--canvas` and body background live without reload.
7. `command-palette-keyboard-and-filter` - the trigger and `Ctrl+K` open the
   dialog with focus on search, Escape closes it, filtering selects the matching
   route, ArrowUp/ArrowDown move the active option, Enter navigates, and a
   no-match query stays open until Escape without navigating.
8. `manual-theme-selector-persistence` - selecting Light/Dark overrides the
   system preference live, survives reload through `localStorage`, System
   removes `data-theme`, and live system color-scheme changes resume.
9. `external-network-canary` - a non-local fetch is aborted and recorded.

## Running

Prerequisites: Node 24.x and project dependencies (`npm ci` or an existing
`node_modules`). Playwright is intentionally not a new dependency; the harness
resolves it in this order:

1. `PLAYWRIGHT_MODULE` env var (path to `playwright/index.mjs` or package name);
2. `node_modules/playwright` (if installed locally with
   `npm install --no-save playwright`);
3. sibling `../playwright-render-smoke-018/node_modules/playwright/index.mjs`
   (the workstation's existing smoke tooling).

Unit tests run with the normal project suite:

```bash
npm test
# or just the harness tests
npx vitest run scripts/qa
```

Full audit (builds the production bundle into the OS temp dir, serves it on an
ephemeral `127.0.0.1` port, then removes the temp build):

```bash
node scripts/qa/audit-ui.mjs --report docs/qa/2026-12-17-ui-audit.json
```

Useful subsets:

```bash
node scripts/qa/audit-ui.mjs --route dashboard --locale ru --theme light
node scripts/qa/audit-ui.mjs --viewport mobile-390x844-dpr3 --no-media
node scripts/qa/audit-ui.mjs --screenshots C:\temp\qa-shots --route reports
node scripts/qa/audit-ui.mjs --base-url http://127.0.0.1:4173 --no-media
```

Options: `--report`, `--base-url`, `--screenshots`, `--concurrency 1..16`
(default 4), repeatable `--route/--theme/--viewport/--locale`,
`--include-audits`, `--no-media`, `--no-scenarios`, `--help`.

Exit codes: `0` all checks passed; `1` one or more findings; `2` harness/runtime
error (missing Playwright, build failure, invalid option).

## Report schema

Compact JSON (`--report`) contains: `environment` (Node, platform, Chromium),
`safety`, `scope` (axes and totals), `summary` (pass/fail counts and
`findingsByCode`), `commandCoverage` (mocked commands called, unsupported
commands), per-route failure summary, `findings`, `media`, and `scenarios`.
Add `--include-audits` to retain every per-page result and metrics.

## Extending

- **New route:** add it to `ROUTES` and `router.tsx`; add the matching entry in
  `AUDIT_ROUTES`. The matrix test reports any drift.
- **New Tauri/CLI command on a load path:** add a fixture in
  `mock-fixtures.mjs` and a handler in `mock-bridge.mjs`, plus an assertion in
  `mock-bridge.test.mjs`. Otherwise the audit fails with
  `UNSUPPORTED_MOCK_COMMAND`.
- **Theme token changes:** if `--canvas` changes in `global.css`, update
  `AUDIT_THEMES`; the matrix test keeps them in sync.

## Known limitations

- Fixtures cover default/load states and the confirmed report build; provider
  write plans, destructive confirmations and OS dialogs are intentionally not
  exercised beyond stub handlers.
- Screenshots are generated on demand and are evidence artifacts, not committed
  baselines; there is no pixel-diff regression store.
- `forced-colors` and `reduced-motion` sweeps verify media activation, layout,
  navigation and errors; they do not replace a manual OS High Contrast review.
- The 200% zoom profile approximates browser zoom as a 640x360 CSS viewport at
  DPR 2 because Playwright has no native page-zoom API.
