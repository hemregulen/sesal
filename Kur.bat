@echo off
setlocal
echo SesAl - Ayri Chrome for Testing profili ve MP3 araclari kuruluyor.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup\install.ps1"
if errorlevel 1 (
  echo Kurulum basarisiz. Yukaridaki hatayi kontrol edin.
  pause
  exit /b 1
)
