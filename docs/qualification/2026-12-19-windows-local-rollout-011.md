# Local Windows Desktop rollout - 0.10.0 to 0.11.0

Date: 2026-12-19 (UTC). Release: `v0.11.0` at tag commit
`833086cec71ddde277edd32bb27df9a7b7ff9d77`, Windows x64 NSIS installer
`LV24.SEO.Optimizer_0.11.0_x64-setup.exe` (`8b0c4c0931f4919722c72ce59a380e4ea8dc7698b24d9ae8934a347c28edc561`).
Bundled engine `lv24-seo 0.18.2` (SQLite schema 17). Machine-readable summary:
[`2026-12-19-windows-local-rollout-011.json`](2026-12-19-windows-local-rollout-011.json).
No paid service, production signing key, provider credential or provider call was used.

## Preflight and backup

- Installed Desktop was `0.10.0` (`lv24-seo-desktop.exe` SHA-256
  `ff49330a2fa07b5c76371eb014a7c3bccdfe29c1429bd125ca4d2e9fb3d432b8`), 839 files,
  bundled engine `0.18.0` (SHA-256
  `267fc9d8a7f6918ed5e1ce7e68e5c3b7e6d8f04ebdccc2d7a406ebdcbc38d6c2`). The user CLI was
  already `lv24-seo 0.18.2`.
- No `lv24-seo-desktop.exe` or `lv24-seo.exe` process was running and an exclusive handle check
  on the live database succeeded. Scheduled task `lv24-seo-indexing` remained `Ready` but its
  action script `~/.config/lv24-seo/schedule/lv24-seo-indexing.vbs` is absent (pre-existing);
  the task was not run or modified.
- Backup destination (owner-only ACL):
  `D:\Backups\lv24-seo\20261219T190710Z-rollout-desktop-0100-to-0110\`.
  - SQLite-consistent workspace backup via the installed engine
    `backup create --config C:\0project\lv24\seo\seo.toml`: archive
    `lv24-seo-backup-20261219T190739Z.zip`, 2,009,425 bytes, SHA-256
    `5a50897a7dea56db793be1e86841dd0c7b0c24e98033d5efff6fbff4dbc80563`.
    Non-destructive `lv24-seo backup restore --to` into `restore-verify-pre` succeeded with
    `quick_check: ok`, schema 17, 31 tables. Read-only `PRAGMA integrity_check` was `ok` on both
    the restored copy and the live database, and every table count matched.
  - Separate owner config/credential copies (`seo.toml` SHA-256
    `5770e718cfd18f88b89ba1cf2423b5e585c830afea5c1135a95985f6141578f0`, `gsc-sa.json` SHA-256
    `bef94b3ee8a507a24075860b90e6631aa0e32a35582841cbe910717bae4633ac`); contents were not printed.
  - Desktop app-state dirs (`%APPDATA%` 3 files, `%LOCALAPPDATA%` 540 files), scheduled-task XML,
    full installed `0.10.0` directory copy (839 files, per-file SHA-256 manifest identical to the
    pre-upgrade install), and the previously retained `0.10.0` installer (SHA-256
    `3b215ceee941d16b76a8b2a06d76380e115350bc612f2149448c97a490530137`).
  - The public `0.11.0` installer was downloaded to the backup `downloads/` directory and matched
    `SHA256SUMS.txt`.

## Production updater attempt and installer cleanup failure

- The real installed `0.10.0` GUI was started. The production updater checked the public
  `latest.json` and displayed `Десктоп 0.10.0`, `Движок 0.18.0` and the update-available badge for
  `0.11.0` (UI Automation evidence captured in the backup `evidence/pre-update-ui.json`).
- The real Settings update panel was opened and `Download and install` was invoked through UI
  Automation. The updater re-checked the endpoint, downloaded the signed installer, verified it
  and launched it with `/P /UPDATE /R /ARGS`; the old Desktop process exited.
- The NSIS installer then aborted with: `Installation Aborted`, `Setup was not completed
  successfully.`, `Previous installation cleanup did not complete. Reinstall manually.`
  Evidence: backup `evidence/updater-installer-failure.json`.
- Observed state after the abort: the old uninstall key was gone, the desktop executable and engine
  executable were missing, and 50 files under `engine/lv24-seo/_internal/*.dist-info` plus
  `uninstall.exe` remained. All 50 files were present in the pre-upgrade `0.10.0` install manifest.
  The workspace database and config hashes were still unchanged. This is a real failure of the
  `0.10.0 -> 0.11.0` in-app `/UPDATE` cleanup path on this machine; the installer hook aborted
  instead of overlaying a partial tree.

## Recovery to the verified public installer

- The aborted installer process was stopped by exact PID. The partial orphan install directory was
  copied into the backup as evidence and then removed, because the registry entry was gone, both
  executables were missing and the installer explicitly requires a clean directory.
- The SHA-256-verified public `LV24.SEO.Optimizer_0.11.0_x64-setup.exe` was run silently (`/S`);
  exit code `0` (4.3 s). Result: registry version `0.11.0`, 782 installed files, desktop
  executable `0.11.0` (SHA-256
  `5c553a52999615c8e943e75e6d5176866f2f3e8c8fc0f92e52b0ce723b731cb0`), bundled engine `0.18.2`
  (SHA-256 `4a1ec6638d4d3bf0fee2d6bf22e622b8e09ef3c5137a3e7e8d6ff7b4a878454d`, matching the
  published release qualification). Evidence: backup `evidence/manual-clean-install-0110.json`.

## Relaunch and data-preservation verification

- The installed `0.11.0` app was launched and inspected through UI Automation. It reported
  `Десктоп 0.11.0` and `Движок 0.18.2`, loaded the real workspace chip
  `lv24.by C:\0project\lv24\seo\seo.toml`, showed no old `0.10.0`/`0.18.0` text and no update
  badge. Its read-only engine sidecars were the bundled `0.18.2` executable running `stats` against
  the real workspace. Evidence: backup `evidence/post-relaunch-ui.json`.
- App settings were preserved (`configPath` still `C:\0project\lv24\seo\seo.toml`, UI locale and
  window bounds unchanged).
- The live workspace database SHA-256 is unchanged before and after the rollout
  (`d7c44169ebdd4829283d87f32824d7cae0ca2e98197634ddb4530604d5176d2c`), `PRAGMA integrity_check`
  is `ok`, schema is 17 and all table counts equal the pre-upgrade restored backup. `seo.toml` and
  `gsc-sa.json` hashes also match the pre-upgrade copies.
- The app window was closed and the exact lingering sidecar PIDs were stopped; no
  `lv24-seo-desktop.exe` or `lv24-seo.exe` process remained. Evidence: backup
  `evidence/final-rollout-result.json`.

## Rollback reference

- Restore the verified `restore-verify-pre` directory or re-install the retained `0.10.0`
  installer/backup `desktop-0.10.0-install` (839 files) and restore the separate config/credentials
  and app-state copies. The engine archive is schema 17 and the `0.10.0` bundle is engine `0.18.0`;
  both use schema 17, but never point an older engine at a modified database without verifying the
  restored backup. The kept `0.11.0` engine is `0.18.2`.

## Known follow-up

- The in-app `0.10.0 -> 0.11.0` NSIS `/UPDATE` path did not complete on this real installation
  because the previous uninstaller left 50 files that were in the old install manifest. A manual
  clean install of the public `0.11.0` installer recovered the machine. The installer cleanup hook
  and NSIS uninstaller behavior should be investigated before relying on in-app updates for the
  next release.
