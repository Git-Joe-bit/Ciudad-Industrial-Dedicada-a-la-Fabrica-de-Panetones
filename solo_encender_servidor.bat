@echo off
REM ------------------------------------------------------------
REM  CENTRAL PANETONERA ALPINA - Solo encender servidor
REM ------------------------------------------------------------

setlocal
cd /d "%~dp0"

set "PUERTO=%~1"
if "%PUERTO%"=="" set "PUERTO=8055"

title Central Panetonera Alpina - Solo Servidor (puerto %PUERTO%)

echo ============================================================
echo  CENTRAL PANETONERA ALPINA - Solo Servidor
echo  Carpeta: %CD%
echo ============================================================
echo.

for /f "tokens=5" %%a in ('netstat -ano -p tcp ^| findstr /R /C:":%PUERTO% .*LISTENING"') do (
  if not "%%a"=="0" (
    echo  Cerrando servidor anterior en puerto %PUERTO% ^(PID %%a^)...
    taskkill /F /PID %%a >nul 2>&1
  )
)

set "PY="
py -3 --version >nul 2>&1
if not errorlevel 1 set "PY=py -3"

if not defined PY (
  python --version >nul 2>&1
  if not errorlevel 1 set "PY=python"
)

if not defined PY (
  echo  ERROR: no se encontro Python 3 en el PATH.
  echo  Instalalo desde https://www.python.org/downloads/
  pause
  exit /b 1
)

echo  Abre manualmente en tu navegador: http://localhost:%PUERTO%/
echo  Presiona Ctrl+C para detener el servidor.
echo.
%PY% "%~dp0server\servidor_local_nocache.py" --port %PUERTO%
if errorlevel 1 pause
