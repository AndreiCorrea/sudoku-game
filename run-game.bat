@echo off
setlocal
cd /d "%~dp0"

REM WinError 10013 = port blocked or in use. Try 5500, 3000, or 49152 if this fails.
set "PORT=8765"

echo Starting server on port %PORT%...
echo If PermissionError persists, edit PORT in this file.
start "Arena FPS server" /D "%~dp0" cmd /k "py -3 -m http.server %PORT% || python -m http.server %PORT%"

timeout /t 2 /nobreak >nul
start "" "http://localhost:%PORT%/"

echo.
echo Opened http://localhost:%PORT%  — close "Arena FPS server" when finished.
pause
