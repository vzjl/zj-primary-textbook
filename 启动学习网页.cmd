@echo off
setlocal EnableExtensions
cd /d "%~dp0"

rem === 1. Locate Node.js: prefer the bundled copy next to this project ===
set "TOOLS=%~dp0..\.tools\node-v26.15.1-win-x64"
set "NODE_EXE=%TOOLS%\node.exe"
set "NPM_CMD=%TOOLS%\npm.cmd"
if exist "%NODE_EXE%" (
  set "PATH=%TOOLS%;%PATH%"
) else (
  where node >nul 2>&1
  if errorlevel 1 goto no_node
  set "NODE_EXE=node"
  set "NPM_CMD=npm.cmd"
)

rem === 2. Dependencies (already installed in normal use) ===
if not exist "node_modules\qrcode" (
  echo [INFO] Installing dependencies, please wait...
  if exist "%NPM_CMD%" (
    call "%NPM_CMD%" ci --cache .npm-cache
  ) else (
    call npm ci --cache .npm-cache
  )
  if errorlevel 1 goto fail
)

rem === 3. Build the PWA web output if missing ===
if not exist "web\index.html" (
  echo [INFO] Building web app, please wait...
  "%NODE_EXE%" primary\pwa.mjs
  if errorlevel 1 goto fail
)

rem === 4. Start the local server unless it is already running ===
"%NODE_EXE%" -e "fetch('http://127.0.0.1:4173/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
if errorlevel 1 (
  echo [INFO] Starting local server...
  start "ZJ Study Server" /min "%NODE_EXE%" primary\serve-web.mjs
  ping -n 4 127.0.0.1 >nul
)

rem === 5. Open the learning page ===
start "" "http://127.0.0.1:4173/"
chcp 65001 >nul
if exist "launch-note.txt" type "launch-note.txt"
echo.
ping -n 16 127.0.0.1 >nul
exit /b 0

:no_node
echo [ERROR] Node.js not found. Put node.exe at ..\.tools\node-v26.15.1-win-x64\node.exe or add node to PATH.
goto fail

:fail
echo [ERROR] Startup failed. Please screenshot the messages above and send feedback.
pause
exit /b 1
