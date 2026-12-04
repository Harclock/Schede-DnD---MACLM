@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
title Schede DnD - creazione dell'installer
echo ==========================================
echo   Schede DnD - creazione dell'installer
echo ==========================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [!] Node.js non e' installato.
  echo     Scaricalo da https://nodejs.org ^(versione LTS^), installalo e poi rilancia questo file.
  echo.
  pause
  exit /b 1
)

echo [1/2] Scarico le dipendenze ^(serve internet; la prima volta richiede qualche minuto^)...
call npm install
if errorlevel 1 goto :fail

echo.
echo [2/2] Creo l'installer...
call npm run dist
if errorlevel 1 goto :fail

echo.
echo ==========================================
echo   FATTO!  L'installer si trova nella cartella "dist":
echo   dist\Schede-DnD-Setup-1.5.0.exe
echo ==========================================
explorer dist
pause
exit /b 0

:fail
net session >nul 2>&1
if not errorlevel 1 goto :hardfail
echo.
echo Qualcosa non e' andato a buon fine. Riprovo con i permessi di amministratore
echo ^(a volte servono per creare l'installer su Windows^)...
powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
exit /b 1

:hardfail
echo.
echo [X] Creazione non riuscita. Leggi il messaggio sopra e guarda la sezione "Problemi" del file LEGGIMI.md.
pause
exit /b 1
