# Work Radar - Chrome install policy.
#
# Adds (or with -Uninstall removes) the Chrome policy that installs Work Radar from the update feed
# on GitHub Pages and keeps it up to date by itself: an ExtensionInstallForcelist entry, plus an
# ExtensionSettings entry that makes Chrome take updates from that feed as well.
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

$HkcuRoot = 'HKCU:\Software\Policies\Google\Chrome'
$HklmRoot = 'HKLM:\Software\Policies\Google\Chrome'
$ForcelistKeyName = 'ExtensionInstallForcelist'
$ExtensionSettingsValueName = 'ExtensionSettings'
$JsonDepth = 10

function Test-IsAdmin {
    $principal = New-Object System.Security.Principal.WindowsPrincipal(
        [System.Security.Principal.WindowsIdentity]::GetCurrent())
    return $principal.IsInRole([System.Security.Principal.WindowsBuiltInRole]::Administrator)
}

function Get-EntrySlots {
    param([string] $ForcelistPath)
    if (-not (Test-Path $ForcelistPath)) { return @() }
    return @((Get-Item $ForcelistPath).Property)
}

function Find-EntrySlots {
    param([string] $ForcelistPath)
    return @(Get-EntrySlots $ForcelistPath | Where-Object {
        (Get-ItemProperty -Path $ForcelistPath -Name $_).$_ -eq $PolicyEntry
    })
}

function Add-ForcelistEntry {
    param([string] $PolicyRoot)
    $forcelistPath = Join-Path $PolicyRoot $ForcelistKeyName
    if (-not (Test-Path $forcelistPath)) { New-Item -Path $forcelistPath -Force | Out-Null }
    if ((Find-EntrySlots $forcelistPath).Count -gt 0) {
        Write-Host "Already installed at $forcelistPath." -ForegroundColor Green
        return
    }
    # Chrome reads every numbered value as its own entry, so take the first free number.
    $slot = 1
    while ((Get-EntrySlots $forcelistPath) -contains "$slot") { $slot++ }
    New-ItemProperty -Path $forcelistPath -Name "$slot" -Value $PolicyEntry -PropertyType String -Force | Out-Null
    Write-Host "Installed the Work Radar policy at $forcelistPath (slot $slot)." -ForegroundColor Green
}

function Remove-ForcelistEntry {
    param([string] $PolicyRoot)
    $forcelistPath = Join-Path $PolicyRoot $ForcelistKeyName
    foreach ($slot in (Find-EntrySlots $forcelistPath)) {
        Remove-ItemProperty -Path $forcelistPath -Name $slot
        Write-Host "Removed the Work Radar policy from $forcelistPath (slot $slot)." -ForegroundColor Green
    }
}

# ExtensionSettings is one JSON value shared by every extension, so other entries are kept as found.
function Read-ExtensionSettings {
    param([string] $PolicyRoot)
    $property = Get-ItemProperty -Path $PolicyRoot -Name $ExtensionSettingsValueName -ErrorAction SilentlyContinue
    if ($null -eq $property) { return New-Object PSObject }
    try {
        return $property.$ExtensionSettingsValueName | ConvertFrom-Json
    } catch {
        throw "$PolicyRoot\$ExtensionSettingsValueName is not valid JSON, so it was left unchanged: $($_.Exception.Message)"
    }
}

function Write-ExtensionSettings {
    param([string] $PolicyRoot, [psobject] $Settings)
    if (@($Settings.PSObject.Properties).Count -eq 0) {
        Remove-ItemProperty -Path $PolicyRoot -Name $ExtensionSettingsValueName -ErrorAction SilentlyContinue
        return
    }
    $json = $Settings | ConvertTo-Json -Depth $JsonDepth -Compress
    New-ItemProperty -Path $PolicyRoot -Name $ExtensionSettingsValueName -Value $json -PropertyType String -Force | Out-Null
}

# Chrome uses the forcelist feed only for the first install. Without this override, every later
# update comes from the update_url in the installed manifest, which older builds do not have.
function Set-UpdateUrlOverride {
    param([string] $PolicyRoot)
    if (-not (Test-Path $PolicyRoot)) { New-Item -Path $PolicyRoot -Force | Out-Null }
    $settings = Read-ExtensionSettings $PolicyRoot
    $entry = [pscustomobject] @{
        installation_mode   = 'force_installed'
        update_url          = $UpdatesUrl
        override_update_url = $true
    }
    $settings | Add-Member -NotePropertyName $ExtensionId -NotePropertyValue $entry -Force
    Write-ExtensionSettings $PolicyRoot $settings
    Write-Host "Chrome takes Work Radar updates from $UpdatesUrl ($PolicyRoot\$ExtensionSettingsValueName)." -ForegroundColor Green
}

function Remove-UpdateUrlOverride {
    param([string] $PolicyRoot)
    if (-not (Test-Path $PolicyRoot)) { return }
    $settings = Read-ExtensionSettings $PolicyRoot
    if ($null -eq $settings.PSObject.Properties[$ExtensionId]) { return }
    $settings.PSObject.Properties.Remove($ExtensionId)
    Write-ExtensionSettings $PolicyRoot $settings
    Write-Host "Removed the Work Radar update setting from $PolicyRoot\$ExtensionSettingsValueName." -ForegroundColor Green
}

function Install-Policy {
    param([string] $PolicyRoot)
    Add-ForcelistEntry $PolicyRoot
    Set-UpdateUrlOverride $PolicyRoot
}

function Uninstall-Policy {
    param([string] $PolicyRoot)
    Remove-ForcelistEntry $PolicyRoot
    Remove-UpdateUrlOverride $PolicyRoot
}

function Restart-Elevated {
    $arguments = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', $PSCommandPath)
    if ($Uninstall) { $arguments += '-Uninstall' }
    Start-Process powershell -Verb RunAs -ArgumentList $arguments -Wait
}

function Show-ItAdvice {
    Write-Host 'You need local admin rights. Without them, ask IT to push this ExtensionInstallForcelist'
    Write-Host "entry through group policy: $PolicyEntry"
    Write-Host "and this ExtensionSettings entry: $ExtensionId = installation_mode force_installed, update_url $UpdatesUrl, override_update_url true"
}

$apply = if ($Uninstall) { ${function:Uninstall-Policy} } else { ${function:Install-Policy} }

if (Test-IsAdmin) {
    # Elevated, HKCU would be the administrator's hive, which Chrome never reads for this user.
    try {
        & $apply $HklmRoot
    } catch {
        Write-Host ('HKLM write failed: ' + $_.Exception.Message) -ForegroundColor Red
        Show-ItAdvice
        Read-Host 'Press Enter to close this window'
        exit 1
    }
} else {
    $isUserPolicyWritten = $false
    try {
        & $apply $HkcuRoot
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
