@echo off
setlocal
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup\install.ps1" -Regular
if errorlevel 1 (
  echo Kurulum basarisiz.
  pause
  exit /b 1
)
pause
