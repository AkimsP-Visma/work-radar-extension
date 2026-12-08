# Work Radar - removes the Chrome install policy. Keep this file next to install.ps1, which does the work.
# Usage:  powershell -ExecutionPolicy Bypass -File .\uninstall.ps1

$installScript = Join-Path $PSScriptRoot 'install.ps1'
if (-not (Test-Path $installScript)) {
    Write-Host "install.ps1 was not found next to this script ($PSScriptRoot). Download both files into one folder." -ForegroundColor Red
    Read-Host 'Press Enter to close this window'
    exit 1
}

& $installScript -Uninstall
