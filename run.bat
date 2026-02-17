@echo off
title Receipt Processor
chcp 65001 >nul 2>&1

REM Create folders if needed
if not exist uploads mkdir uploads
if not exist output mkdir output
if not exist logs mkdir logs

REM Activate venv if exists
if exist venv\Scripts\activate.bat (
    call venv\Scripts\activate.bat
)

REM Check API key
findstr /C:"YOUR_API_KEY_HERE" config.json >nul 2>&1
if not errorlevel 1 (
    echo.
    echo ERROR: API key not set!
    echo Edit config.json and replace YOUR_API_KEY_HERE with your key.
    echo.
    pause
    exit /b 1
)

echo.
echo ====================================================
echo   Receipt Processor
echo ====================================================
echo.
echo   Starting server...
echo   Stop: Ctrl + C
echo ====================================================
echo.

REM Open browser after 2 second delay
start /b cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:5000"

python app.py
pause
