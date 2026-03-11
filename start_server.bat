@echo off
echo ========================================
echo Starting Flask Server...
echo ========================================
echo.

REM Check for Python
echo Checking for Python...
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

python3 --version >nul 2>&1
if %errorlevel% equ 0 (
    set PYTHON_CMD=python3
    goto :found_python
)

echo ERROR: Python not found!
echo Please install Python from https://www.python.org/downloads/
echo Or make sure Python is added to your PATH
pause
exit /b 1

:found_python
echo Python found!
%PYTHON_CMD% --version
echo.

REM Change to server directory
cd server
if %errorlevel% neq 0 (
    echo ERROR: Cannot find server directory!
    pause
    exit /b 1
)
echo Current directory: %CD%
echo.

REM Check if app.py exists
if not exist app.py (
    echo ERROR: app.py not found in server directory!
    pause
    exit /b 1
)

REM Check dependencies
echo Checking dependencies...
%PYTHON_CMD% -c "import flask; import pymysql; print('Dependencies OK')" 2>nul
if %errorlevel% neq 0 (
    echo WARNING: Some dependencies may be missing!
    echo Run: pip install -r requirements.txt
    echo.
)

echo ========================================
echo Starting server on http://localhost:5000
echo Press Ctrl+C to stop the server
echo ========================================
echo.

REM Start the server
%PYTHON_CMD% app.py

REM If we get here, the server stopped
echo.
echo Server stopped.
pause

