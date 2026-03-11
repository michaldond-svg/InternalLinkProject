@echo off
echo ========================================
echo Starting CloudStorage Application
echo ========================================
echo.

REM Check for Python
python --version >nul 2>&1
if %errorlevel% equ 0 (
    set PYTHON_CMD=python
    goto :found_python
)

py --version >nul 2>&1
if %errorlevel% equ 0 (
    set PYTHON_CMD=py
    goto :found_python
)

echo ERROR: Python not found!
pause
exit /b 1

:found_python
echo Python found: 
%PYTHON_CMD% --version
echo.

REM ========================================
REM STEP 1: Start Flask server
REM ========================================
echo.
echo [1/2] Starting Flask API server (port 5000)...
start "Flask Server" cmd /k "cd /d %~dp0server && %PYTHON_CMD% app.py"

REM Wait for Flask to start
timeout /t 3 /nobreak >nul

REM ========================================
REM STEP 2: Start client server
REM ========================================
echo.
echo [2/2] Starting client web server (port 8000)...
start "Client Server" cmd /k "cd /d %~dp0client && %PYTHON_CMD% -m http.server 8000"

REM Wait for client server to start
timeout /t 2 /nobreak >nul

REM ========================================
REM Open browser
REM ========================================
echo.
echo Opening login page in browser...
start http://localhost:8000/login/login.html

echo.
echo ========================================
echo All Servers Started!
echo ========================================
echo.
echo   Flask API:   http://localhost:5000
echo   Client App:  http://localhost:8000/login/login.html
echo.
echo IMPORTANT: Keep all command windows open!
echo.
echo Press any key to exit this window (servers will keep running)...
pause >nul
