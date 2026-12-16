# LV24 SEO Optimizer Desktop 0.10.0

**Status: released (2026-12-16).** `0.10.0` is published on [GitHub Releases](https://github.com/LevapVeeskela/lv24-seo-optimizer-desktop/releases/tag/v0.10.0) for Windows x64, Linux x64 and macOS arm64/x64 from tag `v0.10.0` (commit `e59372955c26fa7f3aad1bd7b885948693895b6a`) by [run 49436363215](https://github.com/LevapVeeskela/lv24-seo-optimizer-desktop/actions/runs/49436363215) (published `2026-12-16T22:00:36Z`). `0.9.9` remains available for rollback and as the previous in-app update source. See [`0.9.9.md`](0.9.9.md) for that release's notes.

| | |
|---|---|
| Desktop version | `0.10.0` (released 2026-12-16) |
| Bundled engine | `lv24-seo 0.18.0` (SQLite schema 17; previous `0.9.9` bundled `0.15.3`) |
| Minimum engine | `lv24-seo 0.18.0` (`MIN_ENGINE_VERSION`) |
| Contracts | regenerated from `lv24-seo 0.18.0` |
| Platforms | Windows x64, Linux x64, macOS arm64 and x64 |
| Auto-update | Windows NSIS, macOS `.app`, Linux AppImage |
| Manual-only | deb, rpm, portable ZIP (MSI is not produced) |
| OS signing | Windows unsigned, macOS ad-hoc, Linux unsigned (updater signatures are separate) |

## Changed

- Offline Regression compares two user-selected HTML snapshots (up to 500 KB each) using the fixed markup or literal JSON-LD profile. The gate distinguishes passed (0), unknown (5) and failed (6); it never renders or fetches snapshots.
- Crawl can explicitly request native bounded heading/link observations; the existing JSON export preserves the raw observation envelope, coverage and fingerprint. CSV remains an issue-only export. Review URL query parameters before sharing.
- Topic Analysis accepts a native-dialog-approved JSON manifest (v1 lexical or v2 supplied embeddings, up to 2 MB). It shows bounded clusters and lexical competitor heading-gap candidates, preserving unassigned and unknown evidence. No model inference, remote fetching or provider writes are exposed.
- Diagnostics includes Content Decay for two explicit stored final page-only GSC collection SHA-256 IDs in the active workspace. It compares exact matched pages with the engine default thresholds, preserves unmatched counts and provider-limited coverage, and never fetches provider data.
- Diagnostics includes a GEO policy tab with observed robots and llms.txt status, a fixed AI crawler/path matrix, unknown evidence and explicit limitations. Only a public HTTP(S) origin is accepted. Offline fixtures use a deterministic mock transport through the installed CLI.
- Diagnostics includes an AEO tab for a user-selected public page URL; Rust allows only the read-only geo content command, fixed strict JSON flags, and no config, file or write arguments. Observed counts and unknown evidence are distinct; no citation or ranking score is computed.
- Integrations now has a local read-only recovery evidence card with bounded pages of indexing attempts, per-URL dispatch/receipt evidence, operator attestation, settlement and handoff details, and report delivery history.
- Rust only allows the two local listing commands with bounded limit/offset and a positive attempt ID for indexing detail. No reconcile, settle, resume, provider write or token is exposed by this card. Operators use the engine CLI for those operations.
- Dispatch intent does not establish provider acceptance or indexing. A missing journal is unavailable, not an empty history. A recovery candidate is not dispatch permission.
- Source fixtures are generated from the exact tagged engine on synthetic local SQLite records; the published-package contract check returned identical bytes.

## Install

Download from [Releases](https://github.com/LevapVeeskela/lv24-seo-optimizer-desktop/releases/tag/v0.10.0) and verify `SHA256SUMS.txt` before running an installer. The release has 18 published assets and 17 `SHA256SUMS.txt` entries (the sums file does not list itself); `latest.json` covers 10 platform entries. Windows NSIS auto-updates; the portable ZIP (`LV24-SEO-Optimizer_0.10.0_x64-portable.zip` plus `.zip.sha256`) is manual. Linux AppImage auto-updates; DEB and RPM are manual. macOS `.app.tar.gz` auto-updates; the DMG is the first install.

## Upgrade safety

Back up the workspace before starting the new engine. Stop older scheduled writers and Desktop instances before migrating SQLite to schema 17. Never point an older engine at a migrated database; restore a verified pre-upgrade backup for rollback. The recovery view is read-only with respect to provider actions and settlement; opening an older workspace may run additive engine schema migrations.

## Release qualification and verification

- Exact release commit CI and the owner-gated run `49436363215` succeeded: preflight, Windows x64, Linux x64, macOS arm64, macOS x64 and `Owner-gated release` jobs all green. The `desktop-release` environment was approved by the repository owner.
- Independent hardened verifier (44 offline regression tests PASS) was run against the public release: tag `v0.10.0` resolves to `e59372955c26fa7f3aad1bd7b885948693895b6a`, the functional source delta from `972011ec45be7e4d22c271e900f1fca044dc22b6` is unchanged, public bytes match the release-run artifacts, `SHA256SUMS.txt` has 17 unique entries, all six signed updater artifacts pass Ed25519 verification with tamper rejection, and `latest.json` has exact tagged notes provenance and a real UTC `pub_date`.
- Public asset SHA-256 values are recorded in `desktop-0.10.0-public-verification.json` in the release verification evidence; key installers: Windows `LV24.SEO.Optimizer_0.10.0_x64-setup.exe` (`3b215cee...`), portable ZIP (`684ffb0d...`), Linux AppImage (`bf865d63...`), DEB (`8fad9cf6...`), RPM (`1294ed92...`), macOS arm64 DMG (`fecdad79...`), macOS x64 DMG (`39707fb5...`).
- OS packages remain unsigned (Windows/Linux) or ad-hoc signed (macOS); updater signatures are separate and required for the in-app update flow. This release is a local desktop shell, not a hosted service.

## Limitations

- WSL Chromium replay hardening merged into engine `0.18.2` is not bundled in Desktop `0.10.0` (which bundles `0.18.0`); WSL-only replay evidence is not native distribution or independent security qualification. At publication time of Desktop 0.10.0, engine 0.18.1 was the latest published engine.
- Release notes and qualification are scoped to this release; older `0.9.x` notes are historical and are not rewritten.
