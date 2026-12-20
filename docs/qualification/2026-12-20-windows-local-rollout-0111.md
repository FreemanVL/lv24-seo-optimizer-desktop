# Local Windows Desktop rollout - 0.11.0 to 0.11.1

Date: 2026-12-20 (UTC). Release: `v0.11.1` at tag commit
`094cd021534623e9dab9b857d44b1b5cc36c84bb`, Windows x64 NSIS installer
`LV24.SEO.Optimizer_0.11.1_x64-setup.exe` (`3bc5c04219e684d71ddbd7fa139960c6e2c7de6743fb22e86c16b0f94683c21b`).
Bundled engine `lv24-seo 0.18.2` (SQLite schema 17). Machine-readable summary:
[`2026-12-20-windows-local-rollout-0111.json`](2026-12-20-windows-local-rollout-0111.json).
No paid service, production signing key, provider credential or provider call was used.

## Preflight and backup

- Installed Desktop was `0.11.0` (`lv24-seo-desktop.exe` SHA-256
  `5c553a52999615c8e943e75e6d5176866f2f3e8c8fc0f92e52b0ce723b731cb0`), 782 files,
  bundled engine `0.18.2` (SHA-256
  `4a1ec6638d4d3bf0fee2d6bf22e622b8e09ef3c5137a3e7e8d6ff7b4a878454d`). The user CLI was
  `lv24-seo 0.18.2`. No `lv24-seo-desktop.exe` or `lv24-seo.exe` process was running and an
  exclusive handle check on the live database succeeded. Scheduled task `lv24-seo-indexing` was
  `Ready` and enabled; its action script exists and was not run or modified.
- Workspace before upgrade: `C:\0project\lv24\seo`; database `data\seo.sqlite3` was 12,754,944
  bytes, SHA-256 `6fe87623fe921bda0c33145e140956a5c9c7565c583ced0e2dc595137b041407`,
  `PRAGMA integrity_check = ok`, `PRAGMA quick_check = ok`, schema 17, 31 tables. Config hash
  `5770e718...` and credential hash `bef94b3ee...` were recorded without printing contents.
  App-state file counts were 3 (`%APPDATA%`) and 541 (`%LOCALAPPDATA%`).
- Backup destination (owner-only ACL):
  `D:\Backups\lv24-seo\20261220T032852Z-rollout-desktop-0110-to-0111\`.
  - SQLite-consistent workspace backup via the installed engine
    `backup create --config C:\0project\lv24\seo\seo.toml`: archive
    `lv24-seo-backup-20261220T033206Z.zip`, 2,184,542 bytes, SHA-256
    `fd989ed0249ddc6f5c7dd1582b725d8f3e44be249d9619d6ed992574b830b771`.
    Non-destructive `lv24-seo backup restore --to` into `restore-verify-pre` succeeded with
    `quick_check: ok`, schema 17, 31 tables; read-only `PRAGMA integrity_check` on the restored
    copy was `ok`, and every table count matched the live database (diff empty) both before and
    after the rollout.
  - Separate owner config/credential copies (`seo.toml`, `gsc-sa.json`; contents not printed).
  - Desktop app-state dirs (3 + 541 files), scheduled-task XML, full installed `0.11.0` directory
    copy (782 files, per-file SHA-256 manifest identical to the pre-upgrade install), and the
    retained verified public `0.11.0` installer (SHA-256
    `8b0c4c0931f4919722c72ce59a380e4ea8dc7698b24d9ae8934a347c28edc561`) for rollback.
  - Public `0.11.1` installer downloaded to the backup `downloads/` directory and matched
    `SHA256SUMS.txt` (`3bc5c042...`), giving an independent recovery/reference artifact.

## First updater attempt and stale vendor registry recovery

- The real installed `0.11.0` GUI was started (PID `12968`). The production updater checked the
  public `latest.json` and displayed `Десктоп 0.11.0`, `Движок 0.18.2` and the update-available
  badge `Доступна версия 0.11.1. Откройте настройки для установки.`
  The real Settings update panel showed `Текущая версия: 0.11.0`, `Версия 0.11.1` and an enabled
  `Скачать и установить` button. Evidence: `pre-update-ui.json`, `update-panel-before-install.json`.
- `Скачать и установить` was invoked through UI Automation. The updater launched
  `...\Temp\LV24 SEO Optimizer-0.11.1-updater-rePfzk\LV24 SEO Optimizer-0.11.1-installer.exe /P /UPDATE /R /ARGS`
  (PID `46492`), the old process exited at `03:36:44Z`, and the registry reported `0.11.1` at
  `03:36:47Z`.
- **Unexpected target:** the auto-relaunched app (PID `47432`, `03:36:50Z`) came from
  `C:\Users\Veeskela\AppData\Local\Temp\lv24-final-stale\install\lv24-seo-desktop.exe`, not the
  real `%LOCALAPPDATA%\LV24 SEO Optimizer` directory. The real install was still `0.11.0` and
  intact. Evidence: `attempt1-wrong-target-gui-update-flow.json`,
  `wrong-target-first-attempt.json`, and `wrong-target-temp-install-manifest.txt`.
- **Root cause:** the generated Tauri NSIS installer restores its previous install directory from
  the default value of `HKCU\Software\lv24\LV24 SEO Optimizer` (`RestorePreviousInstallLocation`,
  `installer.nsi` lines 2466-2468). That vendor key on this workstation still contained a stale
  disposable-test path (`...\Temp\lv24-final-stale\install`); the initial preflight checked the
  Uninstall key but did not record this second key. `/UPDATE` therefore chose the stale registered
  path and created it. This is environment registry pollution from an earlier disposable test, not a
  failure of the `0.11.1` PREINSTALL cleanup hook.
- **Recovery:** the temporary app PID `47432` was closed and exact temporary sidecars were stopped;
  the temporary install manifest was preserved; the temp directory was removed. The vendor key and
  the Uninstall key (`DisplayVersion 0.11.0`, `InstallLocation`, `DisplayIcon`, `UninstallString`)
  were restored to the real `%LOCALAPPDATA%\LV24 SEO Optimizer` path and verified against the
  untouched `0.11.0` executable hash and engine `0.18.2`. The workspace, config and DB hashes were
  unchanged throughout. Evidence: `recovery-to-0.11.0-baseline.json`.

## Production GUI upgrade on the real installation

- The real `0.11.0` app was relaunched (PID `48540`) and captured at `03:41:08Z`: `Десктоп 0.11.0`,
  `Движок 0.18.2`, badge `Доступна версия 0.11.1...`, workspace chip
  `lv24.by C:\0project\lv24\seo\seo.toml`. Before dispatch, the retry explicitly verified that the
  running app path, the `HKCU\Software\lv24\LV24 SEO Optimizer` default value and the Uninstall
  `InstallLocation` all pointed to `C:\Users\Veeskela\AppData\Local\LV24 SEO Optimizer`.
- UI Automation opened the update panel and invoked `Скачать и установить` at `03:41:17Z`.
  The updater launched
  `...\Temp\LV24 SEO Optimizer-0.11.1-updater-TKs4A4\LV24 SEO Optimizer-0.11.1-installer.exe /P /UPDATE /R /ARGS`
  (PID `42108`), the old app exited at `03:41:46Z`, the registry reported `0.11.1` at
  `03:41:51Z`, and the app automatically relaunched at `03:41:54Z` from the real
  `C:\Users\Veeskela\AppData\Local\LV24 SEO Optimizer\lv24-seo-desktop.exe` (PID `51216`).
  No manual installer invocation or security-gate bypass was used. Evidence: `gui-update-flow.json`.
- Post-relaunch UI (`post-relaunch-ui.json`): `Десктоп 0.11.1`, `Движок 0.18.2`, real workspace
  loaded, no old version text, no update badge. Its read-only engine
  sidecars ran the bundled `0.18.2` executable `stats` against
  `C:\0project\lv24\seo\seo.toml`.

## Final state and data preservation

- Registry: `DisplayVersion 0.11.1`; Uninstall `InstallLocation` and vendor key default both
  `C:\Users\Veeskela\AppData\Local\LV24 SEO Optimizer`. Start Menu and Desktop shortcuts target the
  real installed executable.
- Installed files: 782; desktop ProductVersion/FileVersion `0.11.1` (SHA-256
  `e82433e79556f117e42ac7ecbbb76fbaa0a6ac865daf3ef6c56d5a0ac35287f5`), bundled engine `0.18.2`
  (SHA-256 `44dbf549b173328af55d3daf017cb49522c7a6244bc1e3bb295c9db373b5282e`).
- Workspace DB SHA-256 remains `6fe87623fe921bda0c33145e140956a5c9c7565c583ced0e2dc595137b041407`;
  `PRAGMA integrity_check = ok`, `PRAGMA quick_check = ok`, schema 17, 31 tables, all table counts
  equal the pre-upgrade restored backup (diff empty). `seo.toml` and `gsc-sa.json` hashes match the
  pre-upgrade copies. App settings hash matches the backup (`configPath`, `uiLocale` and window
  bounds unchanged).
- The app window was closed cleanly; exact lingering sidecar PIDs `43488` and `70132` were stopped;
  no `lv24-seo-desktop.exe` or `lv24-seo.exe` process remained. Evidence:
  `post-upgrade-state.json`, `post-upgrade-db.json`, `post-close-db.json`, `final-rollout-result.json`.

## Rollback reference

- Manual rollback explicitly uninstalls the installed `0.11.1` package, then reinstalls the verified
  retained public `0.11.0` installer (SHA-256 `8b0c4c09...`) or restores the full
  `desktop-0.11.0-install` copy (782 files) and the separate config/credentials and app-state
  copies. For workspace rollback, restore the verified `restore-verify-pre` backup (or archive
  `fd989ed0...`) into a fresh directory and never point an older engine at a modified database
  without verifying schema compatibility; both lines use schema 17.
- Before any future manual rollback, verify both `HKCU\Software\lv24\LV24 SEO Optimizer` and the
  Uninstall `InstallLocation` point to the real installation path.

## Cleanup and limits

- Temporary wrong-target install, both `0.11.1` updater temp directories, temporary scripts and
  scratch files were removed; the backup evidence directory remains under
  `D:\Backups\lv24-seo\20261220T032852Z-rollout-desktop-0110-to-0111\` with owner-only ACL.
  No paid usage, provider calls, production signing key or security-gate bypass occurred.
- This real Home verification covers the `0.11.0 -> 0.11.1` baseline upgrade through the production
  GUI updater and automatic relaunch. The `0.10.0` stale-leftover cleanup scenarios are covered by
  the native/CI lifecycle evidence in
  [`2026-12-19-windows-installer-cleanup-0111.md`](2026-12-19-windows-installer-cleanup-0111.md);
  a fresh native Linux/macOS runtime run was not performed (see
  [`2026-12-20-windows-release-0111.md`](2026-12-20-windows-release-0111.md)).
