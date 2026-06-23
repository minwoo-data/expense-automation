@echo off
chcp 65001 >nul
REM ============================================================
REM  보다 (Boda) - receipt reader demo launcher
REM  Double-click to start the demo and open it in your browser.
REM  Requires: venv set up (install.bat) + an API key in
REM            %USERPROFILE%\.config\boda\config.json
REM ============================================================
cd /d "%~dp0"

if not exist "venv\Scripts\python.exe" (
  echo [!] venv not found. Run install.bat first.
  pause
  exit /b 1
)

echo ============================================
echo   Boda demo  ^>  http://127.0.0.1:5001
echo   (close this window or press Ctrl+C to stop)
echo ============================================

REM Open the browser, then start the server (server prints status here).
start "" http://127.0.0.1:5001/
venv\Scripts\python demo_app.py

pause
