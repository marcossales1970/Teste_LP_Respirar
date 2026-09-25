@echo off
setlocal
cd /d "%~dp0"

start "Forja Dashboard" cmd /k "npm run dev"
ping 127.0.0.1 -n 4 >nul
start "" "http://localhost:3000/producao"

endlocal
