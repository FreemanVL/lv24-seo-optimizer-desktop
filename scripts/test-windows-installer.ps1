#Requires -Version 7.0
param(
    [Parameter(Mandatory)][string]$Candidate,
    [Parameter(Mandatory)][string]$ExpectedEngine,
    [Parameter(Mandatory)][string]$ExpectedVersion,
    [Parameter(Mandatory)][string]$ExpectedEngineSha256,
    [Parameter(Mandatory)][string]$ExpectedEngineRoot
)
$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true' -or $env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or $env:RUNNER_OS -ne 'Windows' -or -not $IsWindows) {
    throw 'Installer lifecycle is restricted to disposable GitHub-hosted Windows runners.'
}
$reg = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\LV24 SEO Optimizer'
$appData = Join-Path $env:APPDATA 'by.lv24.seo.desktop'
$localData = Join-Path $env:LOCALAPPDATA 'by.lv24.seo.desktop'
$defaultInstall = Join-Path $env:LOCALAPPDATA 'LV24 SEO Optimizer'
foreach ($path in @($reg, $appData, $localData, $defaultInstall, 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\LV24 SEO Optimizer')) {
    if (Test-Path -LiteralPath $path) { throw 'Refusing to touch an existing installation or workspace.' }
}
$root = Join-Path $env:RUNNER_TEMP ("lv24-lifecycle-" + [guid]::NewGuid().ToString('N'))
$install = Join-Path $root 'install'
New-Item -ItemType Directory -Path $root | Out-Null
$old = Join-Path $root 'baseline.exe'
$baseline = 'https://github.com/LevapVeeskela/lv24-seo-optimizer-desktop/releases/download/v0.9.9/LV24.SEO.Optimizer_0.9.9_x64-setup.exe'
Invoke-WebRequest -Uri $baseline -OutFile $old -TimeoutSec 120
if ((Get-FileHash -LiteralPath $old).Hash.ToLowerInvariant() -ne 'f0cb085c9ad7c2e92529c821480bcb67835d3e5088cf84b1e8d4b406456046f6') { throw 'Baseline installer digest mismatch.' }
$candidatePath = (Resolve-Path -LiteralPath $Candidate).Path
if ($ExpectedVersion -in @('0.9.9', '0.10.0', '0.11.0') -or $ExpectedEngineSha256 -notmatch '^[0-9a-fA-F]{64}$') {
    throw 'Candidate version or expected digest is invalid.'
}
function Get-EngineInventory([string]$Directory) {
    $base = (Resolve-Path -LiteralPath $Directory).Path
    $inventory = [ordered]@{}
    foreach ($item in (Get-ChildItem -LiteralPath $base -File -Recurse -Force | Sort-Object FullName)) {
        $relative = [IO.Path]::GetRelativePath($base, $item.FullName)
        $inventory[$relative] = (Get-FileHash -LiteralPath $item.FullName).Hash
    }
    return ($inventory | ConvertTo-Json -Compress)
}
$expectedInventory = Get-EngineInventory $ExpectedEngineRoot
function Assert-EngineInventory([string]$Directory, [string]$Expected) {
    $expectedMap = $Expected | ConvertFrom-Json -AsHashtable
    $actualMap = (Get-EngineInventory (Join-Path $Directory 'engine\lv24-seo')) | ConvertFrom-Json -AsHashtable
    $missing = @($expectedMap.Keys | Where-Object { -not $actualMap.Contains($_) })
    $extra = @($actualMap.Keys | Where-Object { -not $expectedMap.Contains($_) })
    $changed = @($expectedMap.Keys | Where-Object { $actualMap.Contains($_) -and $actualMap[$_] -cne $expectedMap[$_] })
    if ($missing.Count + $extra.Count + $changed.Count -gt 0) {
        [ordered]@{ missing=$missing; extra=$extra; changed=$changed } | ConvertTo-Json -Depth 4 | Write-Output
        throw "Installed engine inventory mismatch: missing=$($missing.Count), extra=$($extra.Count), changed=$($changed.Count)"
    }
}
function Invoke-Nsis([string]$File, [string]$Arguments) {
    $psi = [Diagnostics.ProcessStartInfo]::new($File, $Arguments)
    $psi.UseShellExecute = $false
    $process = [Diagnostics.Process]::Start($psi)
    try {
        if (-not $process.WaitForExit(240000)) {
            $process.Kill($true)
            throw 'Installer timed out.'
        }
        return $process.ExitCode
    } finally { $process.Dispose() }
}
function Run-Nsis([string]$File, [string]$Arguments) {
    $code = Invoke-Nsis $File $Arguments
    if ($code -ne 0) { throw "Installer exit code $code" }
}
function Assert-Installation([string]$Directory, [string]$Version, [string]$EngineVersion, [string]$Digest = '') {
    $entry = Get-ItemProperty -LiteralPath $reg
    if ($entry.DisplayVersion -ne $Version -or $entry.InstallLocation.Trim('"') -ne $Directory) { throw 'Registry version or install location mismatch.' }
    $engine = Join-Path $Directory 'engine\lv24-seo\lv24-seo.exe'
    foreach ($file in @($engine, (Join-Path $Directory 'lv24-seo-desktop.exe'), (Join-Path $Directory 'uninstall.exe'))) {
        if (-not (Test-Path -LiteralPath $file -PathType Leaf)) { throw "Missing installed file: $file" }
    }
    if ($Digest -and (Get-FileHash -LiteralPath $engine).Hash.ToLowerInvariant() -ne $Digest.ToLowerInvariant()) { throw 'Installed engine digest mismatch.' }
    $raw = & $engine version --json
    if ($LASTEXITCODE -ne 0) { throw 'Installed engine smoke failed.' }
    $result = $raw | ConvertFrom-Json
    if ($result.ok -ne $true -or $result.data.version -ne $EngineVersion) { throw 'Installed engine version mismatch.' }
}
$report = [ordered]@{ baseline='0.9.9'; candidate=$ExpectedVersion; engine=$ExpectedEngine; installer_sha256=(Get-FileHash -LiteralPath $candidatePath).Hash.ToLowerInvariant(); steps=@() }
function Mark([string]$Step) {
    $report.steps += $Step
    $report | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $env:GITHUB_WORKSPACE 'installer-lifecycle.json') -Encoding utf8
    Write-Output "$Step PASS"
}
function Get-ReleaseInstaller([string]$Version, [string]$Sha256) {
    $path = Join-Path $root "LV24.SEO.Optimizer_${Version}_x64-setup.exe"
    if (-not (Test-Path -LiteralPath $path)) {
        $uri = "https://github.com/LevapVeeskela/lv24-seo-optimizer-desktop/releases/download/v$Version/LV24.SEO.Optimizer_${Version}_x64-setup.exe"
        Invoke-WebRequest -Uri $uri -OutFile $path -TimeoutSec 120
    }
    if ((Get-FileHash -LiteralPath $path).Hash.ToLowerInvariant() -ne $Sha256.ToLowerInvariant()) { throw "Release installer $Version digest mismatch." }
    return $path
}
function Uninstall-Installation([string]$Directory) {
    $uninstaller = Join-Path $root ("uninstall-" + [guid]::NewGuid().ToString('N') + '.exe')
    Copy-Item -LiteralPath (Join-Path $Directory 'uninstall.exe') -Destination $uninstaller
    Run-Nsis $uninstaller "/S _?=$Directory"
    if (Test-Path -LiteralPath $reg) { throw 'Uninstall registry entry remains.' }
    foreach ($file in @('lv24-seo-desktop.exe', 'engine\lv24-seo\lv24-seo.exe')) {
        if (Test-Path -LiteralPath (Join-Path $Directory $file)) { throw "Installed file remains after uninstall: $file" }
    }
}
$env:LV24_SEO_ALLOW_FILE_SECRETS = '0'
Run-Nsis $old "/S /NS /D=$install"
Assert-Installation $install '0.9.9' '0.15.3'
$baselineInventory = Get-EngineInventory (Join-Path $install 'engine\lv24-seo')
Mark 'baseline_install'
New-Item -ItemType Directory -Path $appData -Force | Out-Null
$marker = Join-Path $appData 'qualification-marker.txt'
[IO.File]::WriteAllText($marker, 'synthetic lifecycle marker')
$markerHash = (Get-FileHash -LiteralPath $marker).Hash
function Assert-Marker {
    if ((Get-FileHash -LiteralPath $marker).Hash -ne $markerHash) { throw 'Synthetic user data changed.' }
}
Run-Nsis $candidatePath "/S /NS /UPDATE /D=$install"
Assert-Installation $install $ExpectedVersion $ExpectedEngine $ExpectedEngineSha256
Assert-EngineInventory $install $expectedInventory
Assert-Marker
Mark 'upgrade'
# Manual rollback explicitly uninstalls the candidate, preserving app data.
# An already-published old installer cannot contain the new cleanup hook.
$rollbackUninstaller = Join-Path $root 'rollback-uninstall-copy.exe'
Copy-Item -LiteralPath (Join-Path $install 'uninstall.exe') -Destination $rollbackUninstaller
Run-Nsis $rollbackUninstaller "/S /UPDATE _?=$install"
if (Test-Path -LiteralPath (Join-Path $install 'engine\lv24-seo')) { throw 'Candidate engine remains before rollback.' }
Assert-Marker
Run-Nsis $old "/S /NS /D=$install"
Assert-Installation $install '0.9.9' '0.15.3'
Assert-EngineInventory $install $baselineInventory
Assert-Marker
Mark 'manual_rollback'
function Run-SignedUpgrade {
    $payloadRoot = Join-Path $root 'signed-update'
    New-Item -ItemType Directory -Path $payloadRoot | Out-Null
    $payload = Join-Path $payloadRoot 'payload.exe'
    Copy-Item -LiteralPath $candidatePath -Destination $payload
    $key = Join-Path $payloadRoot 'test.key'
    $public = "$key.pub"
    # Never use the production signing key, including inherited CI variables.
    Remove-Item Env:TAURI_SIGNING_PRIVATE_KEY,Env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD -ErrorAction SilentlyContinue
    try {
        node node_modules/@tauri-apps/cli/tauri.js signer generate --ci --password "" --write-keys $key *> $null
        if ($LASTEXITCODE -ne 0) { throw 'Ephemeral signer generation failed.' }
        node node_modules/@tauri-apps/cli/tauri.js signer sign --private-key-path $key --password "" --app-version $ExpectedVersion $payload *> $null
        if ($LASTEXITCODE -ne 0) { throw 'Ephemeral installer signing failed.' }
    } finally {
        if (Test-Path -LiteralPath $key) { Remove-Item -LiteralPath $key -Force }
    }
    $python = (uv python find 3.12 | Select-Object -Last 1).Trim()
    if ($LASTEXITCODE -ne 0) { throw 'Python 3.12 unavailable.' }
    $psi = [Diagnostics.ProcessStartInfo]::new($python)
    $psi.UseShellExecute = $false
    foreach ($arg in @('-u', (Join-Path $env:GITHUB_WORKSPACE 'scripts/test-signed-updater-server.py'), '--root', $payloadRoot, '--version', $ExpectedVersion)) {
        $psi.ArgumentList.Add($arg)
    }
    $server = [Diagnostics.Process]::Start($psi)
    try {
        $portFile = Join-Path $payloadRoot 'port.txt'
        for ($i=0; $i -lt 50 -and -not (Test-Path -LiteralPath $portFile); $i++) {
            if ($server.HasExited) { throw 'Loopback server exited.' }
            Start-Sleep -Milliseconds 200
        }
        $port = [int](Get-Content -LiteralPath $portFile -Raw)
        $env:LV24_QA_MANIFEST = "http://127.0.0.1:$port/manifest.json"
        $env:LV24_QA_PUBLIC_KEY = $public
        $env:LV24_QA_INSTALLED_EXE = Join-Path $install 'lv24-seo-desktop.exe'
        cargo test --locked --release --manifest-path src-tauri/Cargo.toml --test updater_lifecycle -- --ignored --exact disposable_signed_nsis_update --nocapture
        if ($LASTEXITCODE -ne 0) { throw 'Signed updater check/download/install failed.' }
        # The updater exits after ShellExecute; independently verify the OS result.
        $deadline = [DateTime]::UtcNow.AddMinutes(4)
        do {
            $entry = Get-ItemProperty -LiteralPath $reg -ErrorAction SilentlyContinue
            if ($entry.DisplayVersion -eq $ExpectedVersion) { break }
            Start-Sleep -Seconds 1
        } while ([DateTime]::UtcNow -lt $deadline)
        if ($entry.DisplayVersion -ne $ExpectedVersion) { throw 'Signed installer did not complete.' }
        Assert-Installation $install $ExpectedVersion $ExpectedEngine $ExpectedEngineSha256
        Assert-EngineInventory $install $expectedInventory
        Assert-Marker
        Mark 'signed_check_download_install'
    } finally {
        if (-not $server.HasExited) { $server.Kill($true); $server.WaitForExit() }
        $server.Dispose()
        Remove-Item Env:LV24_QA_MANIFEST,Env:LV24_QA_PUBLIC_KEY,Env:LV24_QA_INSTALLED_EXE -ErrorAction SilentlyContinue
    }
}

Run-SignedUpgrade
# Execute a copied uninstaller with NSIS _?= to wait for the real uninstall.
Uninstall-Installation $install
Assert-Marker
Mark 'uninstall_preserves_data'

# Real 0.10.0 installations that were upgraded through overlay-based releases can
# contain stale engine files unknown to the 0.10.0 uninstaller. Reproduce that
# state from published installers, then verify bounded cleanup and preservation
# of unrelated files outside engine\lv24-seo.
$installer010 = Get-ReleaseInstaller '0.10.0' '3b215ceee941d16b76a8b2a06d76380e115350bc612f2149448c97a490530137'
$installer011 = Get-ReleaseInstaller '0.11.0' '8b0c4c0931f4919722c72ce59a380e4ea8dc7698b24d9ae8934a347c28edc561'
$legacySource = Join-Path $root 'legacy-0.9.9'
$legacyInstall = Join-Path $root 'legacy-0.10.0'
Run-Nsis $old "/S /NS /D=$legacySource"
Assert-Installation $legacySource '0.9.9' '0.15.3'
Run-Nsis $installer010 "/S /NS /D=$legacyInstall"
Assert-Installation $legacyInstall '0.10.0' '0.18.0'
$staleSourceRoot = Join-Path $legacySource 'engine\lv24-seo'
$legacyEngineRoot = Join-Path $legacyInstall 'engine\lv24-seo'
$seeded = 0
foreach ($file in (Get-ChildItem -LiteralPath $staleSourceRoot -Recurse -File -Force)) {
    $relative = [IO.Path]::GetRelativePath($staleSourceRoot, $file.FullName)
    $destination = Join-Path $legacyEngineRoot $relative
    if (-not (Test-Path -LiteralPath $destination)) {
        New-Item -ItemType Directory -Force -Path ([IO.Path]::GetDirectoryName($destination)) | Out-Null
        Copy-Item -LiteralPath $file.FullName -Destination $destination
        $seeded += 1
    }
}
if ($seeded -lt 1) { throw 'No stale legacy engine files were seeded.' }
$legacyRootNote = Join-Path $legacyInstall 'user-notes.txt'
$legacyEngineNote = Join-Path $legacyInstall 'engine\user-notes.txt'
[IO.File]::WriteAllText($legacyRootNote, 'keep root note')
[IO.File]::WriteAllText($legacyEngineNote, 'keep engine note')
Run-Nsis $candidatePath "/S /NS /UPDATE /D=$legacyInstall"
Assert-Installation $legacyInstall $ExpectedVersion $ExpectedEngine $ExpectedEngineSha256
Assert-EngineInventory $legacyInstall $expectedInventory
Assert-Marker
if (-not (Test-Path -LiteralPath $legacyRootNote -PathType Leaf) -or -not (Test-Path -LiteralPath $legacyEngineNote -PathType Leaf)) { throw 'Unrelated legacy files were not preserved.' }
if ([IO.File]::ReadAllText($legacyRootNote) -ne 'keep root note' -or [IO.File]::ReadAllText($legacyEngineNote) -ne 'keep engine note') { throw 'Unrelated legacy file content changed.' }
Mark 'legacy_0100_stale_upgrade'
Uninstall-Installation $legacyInstall
Assert-Marker
Remove-Item -LiteralPath $legacyInstall -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -LiteralPath $legacySource -Recurse -Force -ErrorAction SilentlyContinue

# Native upgrade from the published 0.11.0 installer.
$install011 = Join-Path $root 'baseline-0.11.0'
Run-Nsis $installer011 "/S /NS /D=$install011"
Assert-Installation $install011 '0.11.0' '0.18.2'
$note011 = Join-Path $install011 'user-notes-0110.txt'
[IO.File]::WriteAllText($note011, 'keep 0.11.0 note')
Run-Nsis $candidatePath "/S /NS /UPDATE /D=$install011"
Assert-Installation $install011 $ExpectedVersion $ExpectedEngine $ExpectedEngineSha256
Assert-EngineInventory $install011 $expectedInventory
Assert-Marker
if ([IO.File]::ReadAllText($note011) -ne 'keep 0.11.0 note') { throw 'Unrelated 0.11.0 file was not preserved.' }
Mark 'baseline_0110_upgrade'
Uninstall-Installation $install011
Assert-Marker
Remove-Item -LiteralPath $install011 -Recurse -Force -ErrorAction SilentlyContinue

# A locked engine leftover must abort before the old uninstaller removes the
# registered installation; unlocking allows the same upgrade to succeed.
$lockedInstall = Join-Path $root 'locked-0.10.0'
Run-Nsis $installer010 "/S /NS /D=$lockedInstall"
Assert-Installation $lockedInstall '0.10.0' '0.18.0'
$lockedFile = Join-Path $lockedInstall 'engine\lv24-seo\_internal\legacy-locked.dist-info\METADATA'
New-Item -ItemType Directory -Force -Path ([IO.Path]::GetDirectoryName($lockedFile)) | Out-Null
[IO.File]::WriteAllText($lockedFile, 'locked stale metadata')
$lockedNote = Join-Path $lockedInstall 'user-notes.txt'
[IO.File]::WriteAllText($lockedNote, 'keep locked note')
$lock = [IO.File]::Open($lockedFile, [IO.FileMode]::Open, [IO.FileAccess]::Read, [IO.FileShare]::Read)
try {
    $lockedCode = Invoke-Nsis $candidatePath "/S /NS /UPDATE /D=$lockedInstall"
    if ($lockedCode -eq 0) { throw 'Upgrade unexpectedly succeeded with a locked engine file.' }
} finally { $lock.Dispose() }
Assert-Installation $lockedInstall '0.10.0' '0.18.0'
if (-not (Test-Path -LiteralPath $lockedFile -PathType Leaf)) { throw 'Locked engine file was removed during aborted upgrade.' }
if ([IO.File]::ReadAllText($lockedNote) -ne 'keep locked note') { throw 'Unrelated file changed during locked upgrade.' }
Mark 'locked_file_abort'
Run-Nsis $candidatePath "/S /NS /UPDATE /D=$lockedInstall"
Assert-Installation $lockedInstall $ExpectedVersion $ExpectedEngine $ExpectedEngineSha256
Assert-EngineInventory $lockedInstall $expectedInventory
Assert-Marker
if ([IO.File]::ReadAllText($lockedNote) -ne 'keep locked note') { throw 'Unrelated file changed after locked retry.' }
Mark 'locked_file_retry'
Uninstall-Installation $lockedInstall
Assert-Marker
Remove-Item -LiteralPath $lockedInstall -Recurse -Force -ErrorAction SilentlyContinue

# A reparse point inside the previous engine tree must abort before mutation
# and must never follow the link or delete the outside target.
$junctionInstall = Join-Path $root 'junction-0.10.0'
Run-Nsis $installer010 "/S /NS /D=$junctionInstall"
Assert-Installation $junctionInstall '0.10.0' '0.18.0'
$sentinel = Join-Path $root 'sentinel'
New-Item -ItemType Directory -Force -Path $sentinel | Out-Null
$sentinelFile = Join-Path $sentinel 'keep.txt'
[IO.File]::WriteAllText($sentinelFile, 'sentinel keep')
$sentinelHash = (Get-FileHash -LiteralPath $sentinelFile).Hash
$junctionLink = Join-Path $junctionInstall 'engine\lv24-seo\_internal\unexpected-link'
New-Item -ItemType Junction -Path $junctionLink -Target $sentinel | Out-Null
if (-not (Test-Path -LiteralPath (Join-Path $junctionLink 'keep.txt'))) { throw 'Junction was not created.' }
$junctionNote = Join-Path $junctionInstall 'user-notes.txt'
[IO.File]::WriteAllText($junctionNote, 'keep junction note')
$junctionCode = Invoke-Nsis $candidatePath "/S /NS /UPDATE /D=$junctionInstall"
if ($junctionCode -eq 0) { throw 'Upgrade unexpectedly succeeded through a reparse point.' }
Assert-Installation $junctionInstall '0.10.0' '0.18.0'
if (-not (Test-Path -LiteralPath $sentinelFile -PathType Leaf) -or (Get-FileHash -LiteralPath $sentinelFile).Hash -ne $sentinelHash) { throw 'Junction target file changed during aborted upgrade.' }
if (-not (Test-Path -LiteralPath (Join-Path $junctionLink 'keep.txt'))) { throw 'Junction link was removed during aborted upgrade.' }
if ([IO.File]::ReadAllText($junctionNote) -ne 'keep junction note') { throw 'Unrelated file changed during junction upgrade.' }
Mark 'junction_path_abort'
[IO.Directory]::Delete($junctionLink)
if (-not (Test-Path -LiteralPath $sentinelFile -PathType Leaf)) { throw 'Junction target was deleted with the link.' }
Run-Nsis $candidatePath "/S /NS /UPDATE /D=$junctionInstall"
Assert-Installation $junctionInstall $ExpectedVersion $ExpectedEngine $ExpectedEngineSha256
Assert-EngineInventory $junctionInstall $expectedInventory
Assert-Marker
if (-not (Test-Path -LiteralPath $sentinelFile -PathType Leaf) -or (Get-FileHash -LiteralPath $sentinelFile).Hash -ne $sentinelHash) { throw 'Sentinel changed after junction retry.' }
if ([IO.File]::ReadAllText($junctionNote) -ne 'keep junction note') { throw 'Unrelated file changed after junction retry.' }
Mark 'junction_path_retry'
Uninstall-Installation $junctionInstall
Assert-Marker
Remove-Item -LiteralPath $junctionInstall -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -LiteralPath $sentinel -Recurse -Force -ErrorAction SilentlyContinue

# A process whose working directory is inside the previous engine tree must
# cause preflight to abort before mutation; retry succeeds after it exits.
$dirlockInstall = Join-Path $root 'dirlock-0.10.0'
Run-Nsis $installer010 "/S /NS /D=$dirlockInstall"
Assert-Installation $dirlockInstall '0.10.0' '0.18.0'
$dirlockPath = Join-Path $dirlockInstall 'engine\lv24-seo\_internal\locked-dir\child'
New-Item -ItemType Directory -Force -Path $dirlockPath | Out-Null
$dirlockNote = Join-Path $dirlockInstall 'user-notes.txt'
[IO.File]::WriteAllText($dirlockNote, 'keep dir lock note')
$holder = $null
try {
    $holderStart = [Diagnostics.ProcessStartInfo]::new((Get-Process -Id $PID).Path, '-NoProfile -Command "Start-Sleep -Seconds 120"')
    $holderStart.UseShellExecute = $false
    $holderStart.CreateNoWindow = $true
    $holderStart.WorkingDirectory = $dirlockPath
    $holder = [Diagnostics.Process]::Start($holderStart)
    Start-Sleep -Milliseconds 500
    if ($holder.HasExited) { throw 'Directory lock holder exited early.' }
    $dirlockCode = Invoke-Nsis $candidatePath "/S /NS /UPDATE /D=$dirlockInstall"
    if ($dirlockCode -eq 0) { throw 'Upgrade unexpectedly succeeded with a locked engine directory.' }
} finally {
    if ($holder) {
        if (-not $holder.HasExited) { $holder.Kill($true); $holder.WaitForExit() }
        $holder.Dispose()
    }
}
Assert-Installation $dirlockInstall '0.10.0' '0.18.0'
if ([IO.File]::ReadAllText($dirlockNote) -ne 'keep dir lock note') { throw 'Unrelated file changed during directory lock abort.' }
Mark 'directory_lock_abort'
Run-Nsis $candidatePath "/S /NS /UPDATE /D=$dirlockInstall"
Assert-Installation $dirlockInstall $ExpectedVersion $ExpectedEngine $ExpectedEngineSha256
Assert-EngineInventory $dirlockInstall $expectedInventory
Assert-Marker
Mark 'directory_lock_retry'
Uninstall-Installation $dirlockInstall
Assert-Marker
Remove-Item -LiteralPath $dirlockInstall -Recurse -Force -ErrorAction SilentlyContinue

# Unexpected engine-root files and excessive nesting must fail preflight
# without mutating the previous installation.
$boundsInstall = Join-Path $root 'bounds-0.10.0'
Run-Nsis $installer010 "/S /NS /D=$boundsInstall"
Assert-Installation $boundsInstall '0.10.0' '0.18.0'
$unexpectedFile = Join-Path $boundsInstall 'engine\lv24-seo\unexpected.txt'
[IO.File]::WriteAllText($unexpectedFile, 'unexpected engine root entry')
$unexpectedCode = Invoke-Nsis $candidatePath "/S /NS /UPDATE /D=$boundsInstall"
if ($unexpectedCode -eq 0) { throw 'Upgrade unexpectedly succeeded with an unexpected engine-root entry.' }
Assert-Installation $boundsInstall '0.10.0' '0.18.0'
if ([IO.File]::ReadAllText($unexpectedFile) -ne 'unexpected engine root entry') { throw 'Unexpected engine-root entry changed during abort.' }
Mark 'unexpected_engine_root_abort'
Remove-Item -LiteralPath $unexpectedFile -Force
$deepRoot = Join-Path $boundsInstall 'engine\lv24-seo\_internal'
for ($i = 1; $i -le 17; $i++) {
    $deepRoot = Join-Path $deepRoot "d$i"
    New-Item -ItemType Directory -Force -Path $deepRoot | Out-Null
}
$deepCode = Invoke-Nsis $candidatePath "/S /NS /UPDATE /D=$boundsInstall"
if ($deepCode -eq 0) { throw 'Upgrade unexpectedly succeeded with excessive engine nesting.' }
Assert-Installation $boundsInstall '0.10.0' '0.18.0'
if (-not (Test-Path -LiteralPath $deepRoot -PathType Container)) { throw 'Deep engine directory was removed during abort.' }
Mark 'bounded_depth_abort'
Remove-Item -LiteralPath (Join-Path $boundsInstall 'engine\lv24-seo\_internal\d1') -Recurse -Force
Run-Nsis $candidatePath "/S /NS /UPDATE /D=$boundsInstall"
Assert-Installation $boundsInstall $ExpectedVersion $ExpectedEngine $ExpectedEngineSha256
Assert-EngineInventory $boundsInstall $expectedInventory
Assert-Marker
Mark 'preflight_bounds_retry'
Uninstall-Installation $boundsInstall
Assert-Marker
Remove-Item -LiteralPath $boundsInstall -Recurse -Force -ErrorAction SilentlyContinue

if (Test-Path -LiteralPath $reg) { throw 'Registry entry remains after regression scenarios.' }
Mark 'regression_scenarios_complete'
