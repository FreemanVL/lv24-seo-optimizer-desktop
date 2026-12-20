# LV24 SEO Optimizer Desktop 0.11.1

**Status: released (2026-12-20).** `0.11.1` is published on [GitHub Releases](https://github.com/LevapVeeskela/lv24-seo-optimizer-desktop/releases/tag/v0.11.1) for Windows x64, Linux x64 and macOS arm64/x64 from tag `v0.11.1` (commit `094cd021534623e9dab9b857d44b1b5cc36c84bb`) by [run 50564040333](https://github.com/LevapVeeskela/lv24-seo-optimizer-desktop/actions/runs/50564040333) (published `2026-12-20T03:13:52Z`). `0.11.1` is the Windows NSIS updater cleanup fix on the `0.11.0` engine line (`lv24-seo 0.18.2`, SQLite schema 17); `0.11.0` remains available for rollback and as the previous in-app update source. See [`0.11.0.md`](0.11.0.md) for that release's notes.

| | |
|---|---|
| Desktop version | `0.11.1` (released 2026-12-20) |
| Bundled engine | `lv24-seo 0.18.2` (SQLite schema 17; unchanged from `0.11.0`) |
| Minimum engine | `lv24-seo 0.18.2` (`MIN_ENGINE_VERSION`, unchanged) |
| Contracts | unchanged from `lv24-seo 0.18.2` |
| Platforms | Windows x64, Linux x64, macOS arm64 and x64 |
| Auto-update | Windows NSIS, macOS `.app`, Linux AppImage |
| Manual-only | deb, rpm, portable ZIP (MSI is not produced) |
| OS signing | Windows unsigned, macOS ad-hoc, Linux unsigned (updater signatures are separate) |

## Fixed

- Windows NSIS `/UPDATE` upgrades no longer abort when the previous installation contains stale engine files left by older overlay-based updates. The old uninstaller removes only files in its own manifest; the `PREINSTALL` hook now preflights and then removes leftover files only under the verified `engine\lv24-seo` directory.
- Cleanup is bounded and does not follow reparse points: it aborts before any mutation on reparse points/junctions, unexpected entries in the engine root, oversized or deeply nested trees, or locked engine files/directories. Cleanup revalidates every path component before deleting. Workspace/configuration/secrets, app data, shortcuts and unrelated files outside `engine\lv24-seo` are preserved. A preflight abort leaves the existing installation registered and usable, and the same upgrade succeeds after resolving the blocker.

## Install

Download from [Releases](https://github.com/LevapVeeskela/lv24-seo-optimizer-desktop/releases/tag/v0.11.1) and verify `SHA256SUMS.txt` before running an installer. The release has 18 published assets and 17 `SHA256SUMS.txt` entries (the sums file does not list itself); `latest.json` covers 10 platform entries (`version` `0.11.1`, all URLs under the release tag with signatures). Windows NSIS (`LV24.SEO.Optimizer_0.11.1_x64-setup.exe` plus `.exe.sig`) auto-updates; the portable ZIP (`LV24-SEO-Optimizer_0.11.1_x64-portable.zip` plus `.zip.sha256`) is manual. Linux AppImage auto-updates; DEB and RPM are manual. macOS `.app.tar.gz` auto-updates; the DMG is the first install.

## Upgrade safety

Back up the workspace and configuration before upgrading. Engine `0.18.2` and SQLite schema 17 are unchanged from `0.11.0`, but never point an older engine at a migrated database; restore a verified pre-upgrade backup for rollback rather than downgrading a migrated database in place.

## Verification

- Reproduced the real `0.10.0 -> 0.11.0` failure in a disposable installation of the public `0.10.0` installer (`3b215cee...`) seeded with the 49 stale engine files from the recorded local rollout: the published `0.11.0` installer aborted with exit code 1, removed the registry entry, and left 50 files (`uninstall.exe` plus 49 stale engine files).
- Native installer tests on the `0.11.1` release cover: upgrade from a `0.10.0` installation with stale engine leftovers, upgrade from the published `0.11.0` baseline, locked engine file abort with intact existing installation and successful retry, locked-directory abort and retry, a directory junction inside the engine tree aborting before mutation while preserving the external target and unrelated files, and preflight rejection of unexpected engine-root entries and excessive nesting. CI runs the extended disposable lifecycle suite with these scenarios; evidence is recorded in [`docs/qualification/2026-12-19-windows-installer-cleanup-0111.md`](../qualification/2026-12-19-windows-installer-cleanup-0111.md).
- The exact tagged commit `094cd021534623e9dab9b857d44b1b5cc36c84bb` corresponds to the completed owner-gated release run `50564040333` (`Desktop build`, `success`); `npm run check`, `npm run contract:check`, Rust checks and the Windows installer lifecycle passed before publication.
- The published asset set, `latest.json` and the 17-entry `SHA256SUMS.txt` manifest were verified against the public release; all manifest SHA-256 values match the GitHub asset digests. Key installers: Windows `LV24.SEO.Optimizer_0.11.1_x64-setup.exe` (`3bc5c042...`), portable ZIP (`6460ef0a...`), Linux AppImage (`b4aace71...`), DEB (`5b4f0626...`), RPM (`edfc1516...`), macOS arm64 DMG (`bbc619c6...`), macOS x64 DMG (`55d9d3ce...`).
- OS packages remain unsigned (Windows/Linux) or ad-hoc signed (macOS); updater signatures are separate and required for the in-app update flow.

## Limitations

- This release changes only the Windows NSIS update cleanup path; Linux and macOS artifacts carry the same `0.11.0` behavior and engine `0.18.2`.
- The local installed Desktop is not rolled forward by publishing this release; rollout to local or server installations remains a separate owner-approved action.
- Release notes and qualification are scoped to this release; older `0.9.x`/`0.10.0` notes are historical and are not rewritten.
