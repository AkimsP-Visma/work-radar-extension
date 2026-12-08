# Work Radar - Chrome install policy.
#
# Adds (or with -Uninstall removes) a Chrome ExtensionInstallForcelist entry, so Chrome installs
# Work Radar from the update feed on GitHub Pages and keeps it up to date by itself.
#
# Per-user HKCU is tried first. Where it is locked by group policy the script relaunches
# elevated and writes the machine-wide HKLM key instead.
#
# Usage:  INSTALL.bat or UNINSTALL.bat in the repository root, or
#         powershell -ExecutionPolicy Bypass -File .\scripts\chrome-policy.ps1 [-Uninstall]
# Afterwards quit Chrome completely and open it again.

param([switch] $Uninstall)

$ErrorActionPreference = 'Stop'

$ExtensionId = 'hjhmehpmjmfcnbofhmnnnhejchcijdbn'
$UpdatesUrl  = 'https://akimsp-visma.github.io/work-radar-extension/updates.xml'
$PolicyEntry = "$ExtensionId;$UpdatesUrl"

$HkcuPath = 'HKCU:\Software\Policies\Google\Chrome\ExtensionInstallForcelist'
$HklmPath = 'HKLM:\Software\Policies\Google\Chrome\ExtensionInstallForcelist'

function Test-IsAdmin {
    $principal = New-Object System.Security.Principal.WindowsPrincipal(
        [System.Security.Principal.WindowsIdentity]::GetCurrent())
    return $principal.IsInRole([System.Security.Principal.WindowsBuiltInRole]::Administrator)
}

function Get-EntrySlots {
    param([string] $RegPath)
    if (-not (Test-Path $RegPath)) { return @() }
    return @((Get-Item $RegPath).Property)
}

function Find-EntrySlots {
    param([string] $RegPath)
    return @(Get-EntrySlots $RegPath | Where-Object {
        (Get-ItemProperty -Path $RegPath -Name $_).$_ -eq $PolicyEntry
    })
}

function Add-Entry {
    param([string] $RegPath)
    if (-not (Test-Path $RegPath)) { New-Item -Path $RegPath -Force | Out-Null }
    if ((Find-EntrySlots $RegPath).Count -gt 0) {
        Write-Host "Already installed at $RegPath." -ForegroundColor Green
        return
    }
    # Chrome reads every numbered value as its own entry, so take the first free number.
    $slot = 1
    while ((Get-EntrySlots $RegPath) -contains "$slot") { $slot++ }
    New-ItemProperty -Path $RegPath -Name "$slot" -Value $PolicyEntry -PropertyType String -Force | Out-Null
    Write-Host "Installed the Work Radar policy at $RegPath (slot $slot)." -ForegroundColor Green
}

function Remove-Entry {
    param([string] $RegPath)
    foreach ($slot in (Find-EntrySlots $RegPath)) {
        Remove-ItemProperty -Path $RegPath -Name $slot
        Write-Host "Removed the Work Radar policy from $RegPath (slot $slot)." -ForegroundColor Green
    }
}

function Restart-Elevated {
    $arguments = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', $PSCommandPath)
    if ($Uninstall) { $arguments += '-Uninstall' }
    Start-Process powershell -Verb RunAs -ArgumentList $arguments -Wait
}

function Show-ItAdvice {
    Write-Host 'You need local admin rights. Without them, ask IT to push this ExtensionInstallForcelist'
    Write-Host "entry through group policy: $PolicyEntry"
}

$apply = if ($Uninstall) { ${function:Remove-Entry} } else { ${function:Add-Entry} }

if (Test-IsAdmin) {
    # Elevated, HKCU would be the administrator's hive, which Chrome never reads for this user.
    try {
        & $apply $HklmPath
    } catch {
        Write-Host ('HKLM write failed: ' + $_.Exception.Message) -ForegroundColor Red
        Show-ItAdvice
        Read-Host 'Press Enter to close this window'
        exit 1
    }
} else {
    $isUserPolicyWritten = $false
    try {
        & $apply $HkcuPath
        $isUserPolicyWritten = $true
    } catch {
        Write-Host ('HKCU is not writable (' + $_.Exception.Message + '). Using HKLM, which needs admin.') -ForegroundColor Yellow
    }

    if (-not $isUserPolicyWritten) {
        try {
            Restart-Elevated
        } catch {
            Write-Host 'Elevation was cancelled or failed.' -ForegroundColor Red
            Show-ItAdvice
            Read-Host 'Press Enter to close this window'
            exit 1
        }
        Read-Host 'Press Enter to close this window'
        exit 0
    }
}

Write-Host ''
Write-Host 'Next: quit Chrome completely (no chrome.exe left in Task Manager), then open it again.'
if (-not $Uninstall) { Write-Host 'The extension appears within about 30 seconds.' }
Read-Host 'Press Enter to close this window'
