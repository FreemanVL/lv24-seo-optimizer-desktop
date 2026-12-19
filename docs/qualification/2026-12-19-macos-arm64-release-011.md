# Native macOS arm64 qualification - Desktop 0.11.0

Date: 2026-12-19. Release: `v0.11.0` at tag commit
`833086cec71ddde277edd32bb27df9a7b7ff9d77`, owner-gated run
[50349239837](https://github.com/LevapVeeskela/lv24-seo-optimizer-desktop/actions/runs/50349239837),
published `2026-12-18T18:29:17Z`. Bundled engine `lv24-seo 0.18.2` (SQLite schema 17).
Machine: native Apple Silicon macOS (`arm64`, Apple M5 Pro, macOS 27.3 build 26C62).
Machine-readable evidence: [`2026-12-19-macos-arm64-release-011.json`](2026-12-19-macos-arm64-release-011.json).
Signature verifier: [`macos-release-011-verify.mjs.txt`](macos-release-011-verify.mjs.txt).
Update smoke harness: [`macos-release-011-update-smoke.rs.txt`](macos-release-011-update-smoke.rs.txt).
No paid service, production signing key or provider credentials were used; network access was limited
to public GitHub release/API reads and crates.io dependencies for the local Rust smoke build.

## Official SHA-256 and signature verification

Downloaded from the public release URL
`https://github.com/LevapVeeskela/lv24-seo-optimizer-desktop/releases/download/v0.11.0/` into a
disposable scratch directory:

| Asset | SHA-256 | Check |
|---|---|---|
| `SHA256SUMS.txt` | `bd7f729dd4528757ce33c34042b46ea68fa4e18f9afcee00be02dbc9eee35662` | matches GitHub asset digest |
| `LV24.SEO.Optimizer_0.11.0_aarch64.dmg` | `648180f1c8b0c619f9bbd50d93a792134117352e0c9039f2bd81ac4815dd0369` | matches `SHA256SUMS.txt` and GitHub asset digest |
| `LV24.SEO.Optimizer_0.11.0_aarch64.app.tar.gz` | `05e9d335582e1dd4c5bd63eba9a89f913110c82581facf8fba4a89c23ae31de6` | matches `SHA256SUMS.txt` and GitHub asset digest |
| `LV24.SEO.Optimizer_0.11.0_aarch64.app.tar.gz.sig` | `6f64b92e6864887a4cf1348e5efc36139b72ce186849f411745e8d8310c04f73` | matches `SHA256SUMS.txt` and GitHub asset digest |
| `latest.json` | `58a053d1c29ae3179656d6308a495080bb0a77c4929c82c5a8eb76c18c664c07` | matches `SHA256SUMS.txt` and GitHub asset digest |

- Tag `v0.11.0` resolves to the release commit `833086ce...`; all six jobs in run `50349239837`
  succeeded; the GitHub release is public, non-draft and non-prerelease.
- `latest.json` is schema-valid, reports `version: 0.11.0` and `pub_date: 2026-12-18T18:29:03Z`,
  and the `darwin-aarch64` / `darwin-aarch64-app` signatures are identical to the `.sig` asset.
- Independent Ed25519 verification with the committed public key in `src-tauri/tauri.conf.json`
  passed (key id `7a92bfc51ba915e1`, signed comment `version:0.11.0`, BLAKE2b-512 prehash, global
  trusted-comment signature). Mutating the payload and mutating the signed version comment were both
  rejected. Equivalent to the run `50349239837` verification recorded on 2026-12-18.

## Read-only DMG mount and disposable app workspace

```bash
hdiutil attach -readonly -nobrowse -noautoopen -mountpoint "<SCRATCH>/mnt" \
  "<SCRATCH>/published/LV24.SEO.Optimizer_0.11.0_aarch64.dmg"
# hfs, local, nodev, nosuid, read-only, noowners, nobrowse
ditto "<SCRATCH>/mnt/LV24 SEO Optimizer.app" "<SCRATCH>/workspace/LV24 SEO Optimizer.app"
hdiutil detach "<SCRATCH>/mnt"
```

- The DMG mounted read-only and contained `LV24 SEO Optimizer.app`; it was copied with `ditto` into a
  disposable workspace and the image was detached.
- Bundle: identifier `by.lv24.seo.desktop`, `CFBundleShortVersionString`/`CFBundleVersion` `0.11.0`,
  `LSMinimumSystemVersion` `13.0`; 156 files in the bundle (152 in the engine tree).
- Main executable `Contents/MacOS/lv24-seo-desktop` SHA-256
  `3cd890ec5af2ae26308f208b2cb52eccc282b64f270f51b18a35ea2e51daa356`; bundled
  `Contents/Resources/engine/lv24-seo/lv24-seo` SHA-256
  `88b320c7090a39219873019a66dc406fdcfca06074db812ed57e627e66cdca9c`; both are Mach-O thin
  `arm64`. App tree content hash `6d47d9178bed3ca5ff87bba8be8a5e19ca84a932692e57a4e779cff35515460d`.
- Code signature is **ad-hoc** as documented (`flags=0x2(adhoc)`, no TeamIdentifier);
  `codesign --verify --deep --strict` passes for the app and `codesign --verify --strict` passes for
  the bundled engine executable. `spctl -a -vvv -t exec` rejects the app because it is not
  Developer-ID signed/notarized. No Gatekeeper bypass, quarantine removal or security-setting change
  was performed.

## Bundled engine and native launch smoke

- Isolated engine invocation with `env -i` and disposable `HOME`/`TMPDIR`:
  `Contents/Resources/engine/lv24-seo/lv24-seo version --json` exited `0` and returned
  `ok: true`, `data.name: "lv24-seo"`, `data.version: "0.18.2"`, `meta.version: "0.18.2"`,
  capabilities schema 1, no warnings.
- Disposable app copy was launched directly (no Finder/Gatekeeper override) under a `sandbox-exec`
  write-isolated profile allowing writes only inside `<SCRATCH>`, with disposable `HOME`, `TMPDIR`
  and XDG directories. The arm64 process stayed alive for the 8 s observation, created its Tauri
  window (`applicationDidFinishLaunching`, `Creating new window`), created only isolated
  `Library/Application Support/by.lv24.seo.desktop/exports` and
  `Library/Logs/by.lv24.seo.desktop/LV24 SEO Optimizer.log` paths, and the production updater plugin
  checked the public endpoint and parsed the `0.11.0` manifest. It terminated cleanly on `SIGTERM`.
- Limitation: the write-isolated sandbox blocked WKWebView cache creation, so the WebKit content
  process logged a termination/restart and no UI interaction or settings persistence was exercised.
  System WebKit helper processes (outside `sandbox-exec`) refreshed their own caches/statistics under
  the existing real `~/Library/Caches/by.lv24.seo.desktop` and
  `~/Library/WebKit/by.lv24.seo.desktop`; the new tauri-origin LocalStorage directory was removed.
  The real installed app bundle, `~/Library/Application Support/by.lv24.seo.desktop` and
  `~/Library/Logs/by.lv24.seo.desktop` were byte-identical before and after.

## Isolated macOS native update smoke

A temporary Rust integration test (not committed to the product source, archived as
[`macos-release-011-update-smoke.rs.txt`](macos-release-011-update-smoke.rs.txt)) exercised the real
`tauri-plugin-updater 2.14.1` with the production `src-tauri/tauri.conf.json` updater config
(production public key, `requireSignedVersion: true`, GitHub `latest.json` endpoint, target
`darwin-aarch64`), using a mock app reporting `0.10.0` and a disposable `LV24 SEO Optimizer.app`
copy in `<SCRATCH>/update-target`. It ran under a write-isolated sandbox with a disposable `TMPDIR`.

- `check()`: announced `0.11.0`, current `0.10.0`.
- `download()`: fetched **32,937,069 bytes** with SHA-256
  `05e9d335582e1dd4c5bd63eba9a89f913110c82581facf8fba4a89c23ae31de6`, exactly the published
  arm64 `.app.tar.gz`. Production signature verification passed.
- Tamper checks: a one-byte mutation was rejected by `verify()` and by `install()`, leaving the
  disposable bundle untouched.
- `install(&bytes)`: succeeded with the real macOS `.app` replacement path (`renamex_np` swap on the
  same volume, no administrator prompt). The disposable bundle afterwards reported Desktop `0.11.0`
  and engine `0.18.2`, passed `codesign --verify --deep --strict`, and its content hash
  `effd75ec81fccbbf023a81347fa667d02e5640e5e8090ab4775e97d5519ca636` was identical before and
  after install (the signed archive tree matches the DMG bundle tree).
- Limitation: the smoke invoked the updater plugin directly rather than clicking the WebView UI and
  did not relaunch the app. The real installed app (pre-existing local version `0.2.2`), its app
  data and security settings were not modified; all downloads, mounts, app copies and the Rust test
  were confined to scratch and removed afterwards.

## Scratch cleanup

All scratch downloads, mounted image, disposable app copies, isolated environment, temporary Rust
test source, Cargo target artifacts and updater scratch directories under `<SCRATCH>` were removed
after evidence was recorded; the DMG was detached and no `lv24-seo` process from this
qualification remained. No repository or server changes beyond this evidence documentation.
