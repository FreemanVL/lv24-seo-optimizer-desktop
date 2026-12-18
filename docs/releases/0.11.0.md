# LV24 SEO Optimizer Desktop 0.11.0

**Status: released (2026-12-18).** `0.11.0` is published on [GitHub Releases](https://github.com/LevapVeeskela/lv24-seo-optimizer-desktop/releases/tag/v0.11.0) for Windows x64, Linux x64 and macOS arm64/x64 from tag `v0.11.0` (commit `833086cec71ddde277edd32bb27df9a7b7ff9d77`) by [run 50349239837](https://github.com/LevapVeeskela/lv24-seo-optimizer-desktop/actions/runs/50349239837) (published `2026-12-18T18:29:17Z`). `0.10.0` remains available for rollback and as the previous in-app update source. See [`0.10.0.md`](0.10.0.md) for that release's notes.

| | |
|---|---|
| Desktop version | `0.11.0` (released 2026-12-18) |
| Bundled engine | `lv24-seo 0.18.2` (SQLite schema 17; previous `0.10.0` bundled `0.18.0`) |
| Minimum engine | `lv24-seo 0.18.2` (`MIN_ENGINE_VERSION`) |
| Contracts | regenerated from `lv24-seo 0.18.2` |
| Platforms | Windows x64, Linux x64, macOS arm64 and x64 |
| Auto-update | Windows NSIS, macOS `.app`, Linux AppImage |
| Manual-only | deb, rpm, portable ZIP (MSI is not produced) |
| OS signing | Windows unsigned, macOS ad-hoc, Linux unsigned (updater signatures are separate) |

## Changed

- Redesigned Dashboard, Portfolio, Site Audit, Recommendations and Reports screens.
- Workflow-grouped navigation, a keyboard command palette (`Ctrl+K`) and persistent System/Light/Dark themes with a neutral graphite palette.
- Refined Settings, Onboarding, Integrations and Tasks layouts; English, Russian and Chinese localization with lazy-loaded RU/ZH locale bundles and lazy process-plugin loading.
- Bundles `lv24-seo 0.18.2` and raises `MIN_ENGINE_VERSION` to `0.18.2`; contracts are regenerated from that engine.
- No new provider writes or automatic rendering.

## Install

Download from [Releases](https://github.com/LevapVeeskela/lv24-seo-optimizer-desktop/releases/tag/v0.11.0) and verify `SHA256SUMS.txt` before running an installer. The release has 18 published assets and 17 `SHA256SUMS.txt` entries (the sums file does not list itself); `latest.json` covers 10 platform entries. Windows NSIS auto-updates; the portable ZIP (`LV24-SEO-Optimizer_0.11.0_x64-portable.zip` plus `.zip.sha256`) is manual. Linux AppImage auto-updates; DEB and RPM are manual. macOS `.app.tar.gz` auto-updates; the DMG is the first install.

## Upgrade safety

Back up the workspace and configuration before upgrading. Stop older scheduled writers and Desktop instances before opening a workspace with the new engine. SQLite schema 17 is unchanged, but never point an older engine at a migrated database; restore a verified pre-upgrade backup for rollback rather than downgrading a migrated database in place.

## Release qualification and verification

- The exact tagged commit `833086cec71ddde277edd32bb27df9a7b7ff9d77` corresponds to the completed owner-gated release run `50349239837`.
- Browser qualification used synthetic IPC fixtures: 504/504 route matrix, 84/84 media checks and 9/9 interactive scenarios. This is browser qualification, not native platform installation or signed updater verification.
- The published asset set, `latest.json` and the 17-entry `SHA256SUMS.txt` manifest were verified against the public release; all manifest SHA-256 values match the GitHub asset digests. Key installers: Windows `LV24.SEO.Optimizer_0.11.0_x64-setup.exe` (`8b0c4c09...`), portable ZIP (`517a4310...`), Linux AppImage (`78ec9ba3...`), DEB (`95de7645...`), RPM (`10e308a1...`), macOS arm64 DMG (`648180f1...`), macOS x64 DMG (`e13b0690...`).
- OS packages remain unsigned (Windows/Linux) or ad-hoc signed (macOS); updater signatures are separate and required for the in-app update flow.

## Limitations

- Native platform installation and signed updater verification remain separate release gates; the browser qualification above does not substitute for them.
- Release notes and qualification are scoped to this release; older `0.9.x`/`0.10.0` notes are historical and are not rewritten.
