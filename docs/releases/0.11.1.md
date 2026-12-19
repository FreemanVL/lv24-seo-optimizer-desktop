# LV24 SEO Optimizer Desktop 0.11.1 - release candidate

**Status: source candidate prepared; not published.** `0.11.1` is the Windows NSIS updater cleanup fix on the `0.11.0` engine line (`lv24-seo 0.18.2`, SQLite schema 17). `0.11.0` remains the latest published release and remains available for rollback. Publication requires an owner-gated Desktop build run with `publish=true` and tag `v0.11.1`; do not rewrite `v0.11.0`. See [`0.11.0.md`](0.11.0.md) for the published release notes.

| | |
|---|---|
| Desktop version | `0.11.1` (prepared candidate) |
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

`0.11.1` is not published yet. When released, assets follow the existing matrix: Windows NSIS `LV24.SEO.Optimizer_0.11.1_x64-setup.exe` (+ `.sig`), portable ZIP, Linux AppImage/deb/rpm, macOS arm64/x64 DMG and `.app.tar.gz`, plus `latest.json` and `SHA256SUMS.txt`. Download and verify `SHA256SUMS.txt` before running an installer. Windows NSIS, macOS `.app` and Linux AppImage auto-update; portable ZIP, deb and rpm are manual-only.

## Upgrade safety

Back up the workspace and configuration before upgrading. Engine `0.18.2` and SQLite schema 17 are unchanged from `0.11.0`, but never point an older engine at a migrated database; restore a verified pre-upgrade backup for rollback rather than downgrading a migrated database in place.

## Verification

- Reproduced the real `0.10.0 -> 0.11.0` failure in a disposable installation of the public `0.10.0` installer (`3b215cee...`) seeded with the 49 stale engine files from the recorded local rollout: the published `0.11.0` installer aborted with exit code 1, removed the registry entry, and left 50 files (`uninstall.exe` plus 49 stale engine files).
- Native installer tests on the `0.11.1` candidate cover: upgrade from a `0.10.0` installation with stale engine leftovers, upgrade from the published `0.11.0` baseline, locked engine file abort with intact existing installation and successful retry, locked-directory abort and retry, a directory junction inside the engine tree aborting before mutation while preserving the external target and unrelated files, and preflight rejection of unexpected engine-root entries and excessive nesting. CI runs the extended disposable lifecycle suite with these scenarios; evidence is recorded in [`docs/qualification/2026-12-19-windows-installer-cleanup-0111.md`](../qualification/2026-12-19-windows-installer-cleanup-0111.md).
- `npm run check`, `npm run contract:check`, Rust checks and the Windows installer lifecycle must pass on the exact candidate commit before publication.

## Limitations

- This release changes only the Windows NSIS update cleanup path; Linux and macOS artifacts carry the same `0.11.0` behavior and engine `0.18.2`.
- Publication, tag creation, production updater signing and rollout to server/local installations remain owner-gated. Do not publish without the required approval.
