@echo off
cd /d "%~dp0"
if not exist node_modules\qrcode call npm ci --cache .npm-cache
if not exist dist\index.html call npm run build
if not exist dist\index.html goto end
node -e "fetch('http://127.0.0.1:4173/').then(r=>r.text()).then(t=>process.exit(t.includes('id=\"root\"')?0:1)).catch(()=>process.exit(1))"
if not errorlevel 1 (
 start "" "http://127.0.0.1:4173/"
 exit /b
)
start "" "http://127.0.0.1:4173/"
node server.mjs
:end
pause
