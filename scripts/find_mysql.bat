@echo off
echo ========================================
echo Finding MySQL Installation
echo ========================================
echo.

echo Checking common MySQL installation paths...
echo.

REM Check Program Files
if exist "C:\Program Files\MySQL" (
    echo [FOUND] MySQL in: C:\Program Files\MySQL
    dir "C:\Program Files\MySQL" /b
    echo.
)

REM Check Program Files (x86)
if exist "C:\Program Files (x86)\MySQL" (
    echo [FOUND] MySQL in: C:\Program Files (x86)\MySQL
    dir "C:\Program Files (x86)\MySQL" /b
    echo.
)

REM Check for XAMPP
if exist "C:\xampp\mysql" (
    echo [FOUND] MySQL in XAMPP: C:\xampp\mysql
    echo.
)

REM Check for WAMP
if exist "C:\wamp64\bin\mysql" (
    echo [FOUND] MySQL in WAMP: C:\wamp64\bin\mysql
    echo.
)

REM Try to find mysql.exe using where
echo Searching for mysql.exe in PATH...
where mysql 2>nul
if %errorlevel% equ 0 (
    echo [OK] MySQL client found in PATH
) else (
    echo [INFO] MySQL client not in PATH
    echo.
    echo To add MySQL to PATH, find the bin folder and add it to your system PATH
    echo Common locations:
    echo   C:\Program Files\MySQL\MySQL Server 8.0\bin
    echo   C:\xampp\mysql\bin
)

echo.
echo Checking for MySQL services...
echo.

REM List all services and filter for MySQL
for /f "tokens=1" %%s in ('sc query type^= service state^= all ^| findstr /i "mysql"') do (
    echo Found service: %%s
    sc query %%s | findstr "DISPLAY_NAME STATE"
    echo.
)

echo.
echo ========================================
echo Next Steps:
echo ========================================
echo.
echo 1. If MySQL is installed but not in PATH:
echo    - Find the MySQL bin folder (usually contains mysql.exe)
echo    - Add it to your system PATH environment variable
echo.
echo 2. If MySQL service is found but not running:
echo    - Run as Administrator: net start [SERVICE_NAME]
echo.
echo 3. If MySQL is in XAMPP:
echo    - Start MySQL from XAMPP Control Panel
echo    - MySQL will be on localhost:3306
echo.
pause

