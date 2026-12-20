# Windows NSIS PREINSTALL cleanup fix - Desktop 0.11.1 candidate

Date: 2026-12-19. Status: local and CI candidate verification, subsequently **published as
`v0.11.1` on 2026-12-20** from commit `094cd021534623e9dab9b857d44b1b5cc36c84bb` (engine `0.18.2`,
SQLite schema 17). The candidate-state evidence below is preserved as recorded on 2026-12-19; see
[`2026-12-20-windows-release-0111.md`](2026-12-20-windows-release-0111.md) and
[`2026-12-20-windows-local-rollout-0111.md`](2026-12-20-windows-local-rollout-0111.md) for the
post-publication release/signature verification and real Windows rollout.
Machine-readable candidate evidence: [`2026-12-19-windows-installer-cleanup-0111.json`](2026-12-19-windows-installer-cleanup-0111.json).
No paid service, production signing key, provider credential or provider call was used.

## Root cause

1. The public `0.10.0` installer: `3b215ceee941d16b76a8b2a06d76380e115350bc612f2149448c97a490530137`.
   Its NSIS uninstaller removes only files in its own manifest. The recorded real
   local install had 839 files (790 from `0.10.0` plus 49 stale engine files left
   under `engine\lv24-seo\_internal` by older overlay-based updates).
2. Public `0.11.0` installer (`8b0c4c0931f4919722c72ce59a380e4ea8dc7698b24d9ae8934a347c28edc561`)
   ran the old uninstaller, then its `PREINSTALL` hook aborted because
   `engine\lv24-seo` was still non-empty. The old uninstaller had already removed the
   uninstall registry entry and main executables, leaving 50 files
   (`uninstall.exe` plus 49 stale engine files) — the failure recorded in
   [`2026-12-19-windows-local-rollout-011.md`](2026-12-19-windows-local-rollout-011.md).

Reproduced in a disposable directory from the real public installers: fresh `0.10.0`
(790 files) + the 49 stale files from the recorded manifest (839 files total) ->
`0.11.0` installer `/S /NS /UPDATE` returned exit code `1`, left `50` files, and
removed the registry entry.

## Fix implemented

[`src-tauri/windows/installer-hooks.nsh`](../../src-tauri/windows/installer-hooks.nsh):

- **Preflight before mutation**: validate the existing `engine\lv24-seo` tree
  (`lv24-seo.exe` plus `_internal`) through only regular files/directories:
  reject reparse points/junctions at any depth and unexpected direct engine-root
  entries; bound total entries at 8192 and depth at 16; open every directory and
  regular file with `DELETE` access to detect locked paths before running the old
  uninstaller.
- **Bounded cleanup after the registered previous uninstaller** (`/S /UPDATE`):
  revalidate every path component from `$INSTDIR` through `engine\lv24-seo`,
  `_internal` and `lv24-seo.exe` as non-reparse entries before deleting; then
  delete leftover regular files and directories only under `engine\lv24-seo`,
  collecting entries before deletion so no directory handle blocks child removal,
  rechecking reparse attributes and refusing to follow links. Never deletes
  `$INSTDIR` root files, sibling files under `engine`, app data or workspace data.
- **Safe failure**: locked files/directories, junctions/redirected paths, oversized
  or deeply nested trees and unexpected engine-root entries abort with exit code
  `1` and a clear message before the old uninstaller runs, leaving the previous
  installation registered and usable.

## Local native verification

Built candidate `0.11.1` installer locally (unsigned; local engine rebuild from the
pinned `0.18.2` wheel, SHA-256 `ff426e...`; local installer SHA-256 `88e2fa99...`).
The real local `0.11.0` install and workspace were not modified; registry keys and
shortcuts used by disposable test installs were snapshotted and restored exactly.

1. **Exact stale scenario**: public `0.10.0` + 49 stale files + unrelated root and
   engine-parent files -> candidate `/S /NS /UPDATE` exited `0` in 7.1 s; 0 stale
   files remained, unrelated files were preserved, registry reported `0.11.1`, and
   bundled engine reported `0.18.2`.
2. **Disposable lifecycle** (temporary copy of [`scripts/test-windows-installer.ps1`](../../scripts/test-windows-installer.ps1)
   with the CI-only guard relaxed, temporary app-data marker root, snapshot restore):
   all steps passed:
   `baseline_install`, `upgrade`, `manual_rollback`, `signed_check_download_install`,
   `uninstall_preserves_data`, `legacy_0100_stale_upgrade`, `baseline_0110_upgrade`,
   `locked_file_abort`, `locked_file_retry`, `junction_path_abort`,
   `junction_path_retry`, `directory_lock_abort`, `directory_lock_retry`,
   `unexpected_engine_root_abort`, `bounded_depth_abort`,
   `preflight_bounds_retry`, `regression_scenarios_complete`.
3. **Locked file**: stale file locked with a read-only share caused nonzero abort
   while the `0.10.0` registry entry, desktop executable, engine executable and
   unrelated file remained intact; after release the retry upgraded successfully
   and matched the exact candidate engine inventory.
4. **Locked directory**: a hidden process whose working directory was inside
   `_internal` caused nonzero preflight abort while the `0.10.0` installation stayed
   registered and intact; after it exited, the retry succeeded.
5. **Malicious path (junction)**: junction inside `engine\lv24-seo\_internal` caused
   nonzero abort before mutation; the outside sentinel file stayed byte-identical,
   the junction and unrelated install file stayed intact, and the `0.10.0`
   installation remained registered. After removing only the junction, retry
   upgraded successfully with the sentinel and unrelated file preserved.
6. **Bounds and unexpected layout**: an unexpected file directly under
   `engine\lv24-seo` and 17 nested directories under `_internal` each aborted in
   preflight with the `0.10.0` installation intact; removing the crafted entries
   allowed the same upgrade to succeed.

## CI and owner gate

`Windows installer lifecycle` workflow was extended (same script) to cover the
disposable lifecycle and regression scenarios above on a GitHub-hosted Windows
runner. Final candidate code commit
`3a81e606b1c485ce14845594fb5c7f4dc1138fb6` passed:

- `Windows installer lifecycle`: run
  [`50538425530`](https://github.com/LevapVeeskela/lv24-seo-optimizer-desktop/actions/runs/50538425530)
  (`success`).
- Standard CI (web, contracts, Rust matrix, audit): run
  [`50538419635`](https://github.com/LevapVeeskela/lv24-seo-optimizer-desktop/actions/runs/50538419635)
  (`success`).

At the time of this candidate record, publication was not yet performed: tag `v0.11.1`, production
updater signing, GitHub release creation and post-release rollout were owner-gated. The owner-gated
run `50564040333` subsequently published `v0.11.1` on 2026-12-20; post-publication evidence is in
[`2026-12-20-windows-release-0111.md`](2026-12-20-windows-release-0111.md) and
[`2026-12-20-windows-local-rollout-0111.md`](2026-12-20-windows-local-rollout-0111.md).
