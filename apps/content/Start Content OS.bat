@echo off
REM Start Content OS on Windows (double-click). Keep this window open while you use Content OS.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install the LTS version from https://nodejs.org and try again ^(see SETUP.md^).
  pause
  exit /b 1
)
if not exist "node_modules\@anthropic-ai\sdk" (
  echo First start: installing one small part ^(needs internet, about a minute^)...
  call npm install --no-audit --no-fund
)
if "%PORT%"=="" set PORT=4790
start "" /b powershell -NoProfile -Command "Start-Sleep -Seconds 2; Start-Process 'http://localhost:%PORT%'"
echo Starting Content OS. Close this window to stop it.
node server.mjs
pause
