@echo off
setlocal
cd /d "%~dp0"

start "Forja Dashboard" cmd /k "npm run dev"
timeout /t 3 /nobreak >nul
start "" "http://localhost:3000/producao"

endlocal
