@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js non trovato. Installalo da https://nodejs.org ^(versione LTS^).
  pause
  exit /b 1
)
if not exist node_modules ( call npm install )
call npm start
