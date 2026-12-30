@echo off
REM ------------------------------------------------------------
REM  CENTRAL PANETONERA ALPINA - Encender servidor y abrir proyecto
REM ------------------------------------------------------------

setlocal
cd /d "%~dp0"

set "PUERTO=%~1"
if "%PUERTO%"=="" set "PUERTO=8055"

title Central Panetonera Alpina - Servidor + Proyecto (puerto %PUERTO%)

echo ============================================================
echo  CENTRAL PANETONERA ALPINA - Servidor + Abrir Proyecto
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

echo  Presiona Ctrl+C para detener el servidor.
echo.
%PY% "%~dp0server\servidor_local_nocache.py" --port %PUERTO% --open
if errorlevel 1 pause
