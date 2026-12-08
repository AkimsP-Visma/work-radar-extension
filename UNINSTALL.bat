@echo off
rem Double-click to remove Work Radar. The work is done by scripts\chrome-policy.ps1.
if not exist "%~dp0scripts\chrome-policy.ps1" (
    echo scripts\chrome-policy.ps1 was not found. Download the whole repository as a ZIP and unpack it first.
    pause
    exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\chrome-policy.ps1" -Uninstall
