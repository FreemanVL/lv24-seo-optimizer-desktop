# Public release and Windows update verification - Desktop 0.11.0

Date: 2026-12-18. Release: `v0.11.0` at tag commit
`833086cec71ddde277edd32bb27df9a7b7ff9d77`, owner-gated run
[50349239837](https://github.com/LevapVeeskela/lv24-seo-optimizer-desktop/actions/runs/50349239837),
published `2026-12-18T18:29:17Z`. Bundled engine `lv24-seo 0.18.2` (SQLite schema 17).

Machine-readable evidence: [`2026-12-18-windows-release-011.json`](2026-12-18-windows-release-011.json).
Verifier source: [`windows-release-011-verify.py.txt`](windows-release-011-verify.py.txt).
Update smoke harness: [`windows-release-011-update-smoke.rs.txt`](windows-release-011-update-smoke.rs.txt).
No paid service, production signing key or provider credentials were used; the only network calls were
public GitHub release/run reads.

## Independent cryptographic release verification

Run from the repository root with Python `cryptography` and an authenticated `gh` CLI:

```bash
python docs/qualification/windows-release-011-verify.py.txt 0.11.0 \
  833086cec71ddde277edd32bb27df9a7b7ff9d77 50349239837 . \
  833086cec71ddde277edd32bb27df9a7b7ff9d77
```

Result: exit 0, `ok: true`.

- All six jobs in run `50349239837` succeeded; the GitHub release is public, non-draft and
  non-prerelease; tag `v0.11.0` resolves to the exact release commit. For this release the tag commit
  is the functional release commit itself, so the functional delta against the same SHA is empty.
- All 18 published assets were downloaded. `SHA256SUMS.txt` has 17 unique entries (the sums file does
  not list itself) and every entry matches the downloaded bytes and the public GitHub URL.
- `latest.json` validates against `contracts/latest.schema.json`, has the 10 expected platform keys
  (Windows NSIS, Linux AppImage/DEB/RPM, macOS arm64/x64 generic and `.app` aliases) and embeds the
  published signatures.
- Independent Ed25519 (minisign, BLAKE2b-512 prehash) verification passed for all six signed updater
  artifacts: Windows `LV24.SEO.Optimizer_0.11.0_x64-setup.exe`, Linux
  `LV24.SEO.Optimizer_0.11.0_amd64.AppImage`, `LV24.SEO.Optimizer_0.11.0_amd64.deb`,
  `LV24.SEO.Optimizer-0.11.0-1.x86_64.rpm`, macOS arm64 and x64 `.app.tar.gz`. Each key ID matches the
  public key in `src-tauri/tauri.conf.json`, the signed comment names version `0.11.0`,
  `requireSignedVersion` is `true`, and both payload-byte and signed-version-comment tampering were
  rejected for every signed artifact.
- Every published build artifact is byte-identical to the corresponding `desktop-*` artifact from the
  release run. Portable ZIP SHA-256 `517a43105516f13fee3a9add4e6848a8d3dbfb94e8ff72e5606e009b9a03a5a2`
  matches its adjacent `.zip.sha256`.

Key asset SHA-256 values:

| Asset | SHA-256 |
|---|---|
| `LV24.SEO.Optimizer_0.11.0_x64-setup.exe` | `8b0c4c0931f4919722c72ce59a380e4ea8dc7698b24d9ae8934a347c28edc561` |
| `LV24-SEO-Optimizer_0.11.0_x64-portable.zip` | `517a43105516f13fee3a9add4e6848a8d3dbfb94e8ff72e5606e009b9a03a5a2` |
| `LV24.SEO.Optimizer_0.11.0_amd64.AppImage` | `78ec9ba35efa7872bd306f404bfeff740d78e8f1a24a9fb6a3b52010f316bfcc` |
| `LV24.SEO.Optimizer_0.11.0_amd64.deb` | `95de76451b0dbef286268a7b543b7ced984cedb9cdcefb1f4913fec710ba8108` |
| `LV24.SEO.Optimizer-0.11.0-1.x86_64.rpm` | `10e308a1fed6574c26f99a4e9935f800e2f10c4bb98442739fa0d5567ed9a6cf` |
| `LV24.SEO.Optimizer_0.11.0_aarch64.dmg` | `648180f1c8b0c619f9bbd50d93a792134117352e0c9039f2bd81ac4815dd0369` |
| `LV24.SEO.Optimizer_0.11.0_x64.dmg` | `e13b069086292cb48d1c1aa0cfa5ac3d40d9e737d9a694d5fca1cd1167f3c629` |

## Isolated Windows native update smoke

The smoke exercised the real `tauri-plugin-updater 2.14.1` code with the production
`src-tauri/tauri.conf.json` updater config (production public key, `requireSignedVersion: true`,
GitHub `latest.json` endpoint). It did not use a test key, a loopback manifest or production
credentials.

- The public `0.10.0` NSIS installer (`3b215ceee941d16b76a8b2a06d76380e115350bc612f2149448c97a490530137`)
  installed a disposable baseline to a temporary path; the installed desktop reported `0.10.0` and its
  bundled engine reported `0.18.0`.
- The production updater `check()` reported current `0.10.0` with available version `0.11.0`.
- `download()` fetched 27,505,211 bytes with SHA-256
  `8b0c4c0931f4919722c72ce59a380e4ea8dc7698b24d9ae8934a347c28edc561`, exactly the published Windows
  installer. The plugin's production-key `verify()` passed; flipping one payload byte was rejected.
- `install()` launched the real signed NSIS installer in passive `/UPDATE` mode against the disposable
  path. After it exited, the registry entry pointed at the temporary path with version `0.11.0`, the
  desktop executable reported ProductVersion/FileVersion `0.11.0`, and the bundled engine reported
  `0.18.2` (`4a1ec6638d4d3bf0fee2d6bf22e622b8e09ef3c5137a3e7e8d6ff7b4a878454d`). The bundled engine
  tree (780 files) was byte-identical to the public portable ZIP's engine tree.
- Cleanup used the temporary uninstaller, then restored the original `HKCU` uninstall/vendor keys and
  Start Menu/Desktop shortcuts. The real local install inventory (839 files) was byte-identical to the
  pre-smoke state, the real installed app stayed at `0.10.0`, and no `lv24-seo*` process remained.
  The real user workspace and app state were not touched.

Limitations: the smoke used the updater plugin directly rather than clicking the WebView UI and
suppressed automatic relaunch (`restart_after_install = false`). The local installed Desktop instance
was not rolled forward; that remains an owner-approved local rollout action. macOS/Linux native
installation and updater execution were not re-run for this release, and this qualification does not
change the unsigned OS-package policy (macOS ad-hoc, Windows/Linux unsigned; updater signatures are
separate).
