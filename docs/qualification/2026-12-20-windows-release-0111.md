# Public release and cryptographic verification - Desktop 0.11.1

Date: 2026-12-20. Release: `v0.11.1` at tag commit
`094cd021534623e9dab9b857d44b1b5cc36c84bb`, owner-gated run
[50564040333](https://github.com/LevapVeeskela/lv24-seo-optimizer-desktop/actions/runs/50564040333),
published `2026-12-20T03:13:52Z`. Bundled engine `lv24-seo 0.18.2` (SQLite schema 17).

Machine-readable evidence:
[`2026-12-20-windows-release-0111.json`](2026-12-20-windows-release-0111.json).
Independent verifier:
[`windows-release-011-verify.py.txt`](windows-release-011-verify.py.txt) (version-agnostic; invoked
with the `0.11.1` arguments below).
No paid service, production signing key, private key or provider credential was used; the only
network calls were public GitHub release/run reads.

## Independent cryptographic release verification

Run from the repository root with Python `cryptography` and an authenticated `gh` CLI:

```bash
python docs/qualification/windows-release-011-verify.py.txt 0.11.1 \
  094cd021534623e9dab9b857d44b1b5cc36c84bb 50564040333 . \
  094cd021534623e9dab9b857d44b1b5cc36c84bb
```

Result: exit 0, `ok: true`.

- All six jobs in run `50564040333` succeeded: `Release preflight`, `Build windows-x64`,
  `Build linux-x64`, `Build macos-arm64`, `Build macos-x64` and `Owner-gated release`. The GitHub
  release is public, non-draft and non-prerelease; tag `v0.11.1` resolves to the exact release commit.
  For this release the tag commit is the functional release commit itself, so the functional delta
  against the same SHA is empty.
- All 18 published assets were downloaded. `SHA256SUMS.txt` has 17 unique entries (the sums file
  does not list itself) and every entry matches the downloaded bytes and the public GitHub URL.
- `latest.json` validates against `contracts/latest.schema.json`, has the 10 expected platform keys
  (Windows NSIS, Linux AppImage/DEB/RPM, macOS arm64/x64 generic and `.app` aliases) and embeds the
  published signatures.
- Independent Ed25519 (minisign, BLAKE2b-512 prehash) verification passed for all six signed updater
  artifacts: Windows `LV24.SEO.Optimizer_0.11.1_x64-setup.exe`, Linux
  `LV24.SEO.Optimizer_0.11.1_amd64.AppImage`, `LV24.SEO.Optimizer_0.11.1_amd64.deb`,
  `LV24.SEO.Optimizer-0.11.1-1.x86_64.rpm`, macOS arm64 and x64 `.app.tar.gz`. Each key ID matches
  the public key in `src-tauri/tauri.conf.json`, the signed comment names version `0.11.1`,
  `requireSignedVersion` is `true`, and both payload-byte and signed-version-comment tampering were
  rejected for every signed artifact.
- Every published build artifact is byte-identical to the corresponding `desktop-*` artifact from the
  release run. Portable ZIP SHA-256 `6460ef0a65975a2f724264dd11f444f2a7bdcd13a752a9f92a943b09f74c2668`
  matches its adjacent `.zip.sha256`.

Key asset SHA-256 values:

| Asset | SHA-256 |
|---|---|
| `LV24.SEO.Optimizer_0.11.1_x64-setup.exe` | `3bc5c04219e684d71ddbd7fa139960c6e2c7de6743fb22e86c16b0f94683c21b` |
| `LV24-SEO-Optimizer_0.11.1_x64-portable.zip` | `6460ef0a65975a2f724264dd11f444f2a7bdcd13a752a9f92a943b09f74c2668` |
| `LV24.SEO.Optimizer_0.11.1_amd64.AppImage` | `b4aace71d90f601ec3886f1e86889d510745a391505aaa0d6a76f5fa62a830ba` |
| `LV24.SEO.Optimizer_0.11.1_amd64.deb` | `5b4f0626bf13ae95a21f23453401fe8c36b25c31250d663dd75863b5e1982995` |
| `LV24.SEO.Optimizer-0.11.1-1.x86_64.rpm` | `edfc1516d7b416f4402b2f8a9e8770803187d5ea6ca7d04e9ed8261eb616b36c` |
| `LV24.SEO.Optimizer_0.11.1_aarch64.dmg` | `bbc619c6118bafe2cbe5ebdeff5b5df0a4e2da5269b70896f24d55045af1182c` |
| `LV24.SEO.Optimizer_0.11.1_x64.dmg` | `55d9d3ced0a3bd079feffba0726ae44c366226ffeadfc2dd2cd0f27fa9be9c72` |
| `latest.json` | `de19fcab83841373fa4daa2875201839c8f5ecdeddac571800c45dff51aabe36` |
| `SHA256SUMS.txt` | `763429eba82e35dd4ff622fef9b3de7d3c57466c58c71dd83f463ccd818790bc` |

## Linux evidence and documented limits

- CI job `Build linux-x64` in run `50564040333` succeeded through Linux Tauri dependency installation,
  onedir sidecar build, sidecar verification, Tauri installer build and release artifact upload.
- The three published Linux artifacts (`AppImage`, `deb`, `rpm`) and their signatures were downloaded
  and verified as part of a full asset set above; all three updater signatures verified independently,
  and all four Linux `latest.json` entries (`linux-x86_64`, `linux-x86_64-appimage`,
  `linux-x86_64-deb`, `linux-x86_64-rpm`) match the published assets and signatures.
- No fresh native Linux runtime, package-install or in-app updater run was performed for this
  Windows-qualified maintenance release. This is the same documented limitation recorded in
  [`docs/releases/0.11.0.md`](../releases/0.11.0.md) and
  [`2026-12-18-windows-release-011.md`](2026-12-18-windows-release-011.md); `0.11.1` changes only the
  Windows NSIS cleanup path and carries the same `0.11.0` Linux/macOS behavior and engine `0.18.2`.
- macOS jobs and assets were likewise verified from the published release and CI artifacts; no fresh
  native macOS runtime launch is claimed for `0.11.1`.
