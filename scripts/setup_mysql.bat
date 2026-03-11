@echo off
echo ========================================
echo MySQL Setup Helper
echo ========================================
echo.
echo This script will help you set up MySQL for the project.
echo.

REM Check if running as administrator
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo [WARNING] This script should be run as Administrator
    echo Some commands may require administrator privileges.
    echo.
)

REM Check for MySQL service
echo Step 1: Checking MySQL service...
echo.

sc query MySQL80 >nul 2>&1
if %errorlevel% equ 0 (
    set MYSQL_SERVICE=MySQL80
    goto :found_service
)

sc query MySQL >nul 2>&1
if %errorlevel% equ 0 (
    set MYSQL_SERVICE=MySQL
    goto :found_service
)

sc query MySQL57 >nul 2>&1
if %errorlevel% equ 0 (
    set MYSQL_SERVICE=MySQL57
    goto :found_service
)

echo [ERROR] MySQL service not found!
echo.
echo Please install MySQL first:
echo   1. Download from: https://dev.mysql.com/downloads/mysql/
echo   2. Or use: winget install Oracle.MySQL
echo   3. During installation, set root password (or leave empty for development)
echo.
pause
exit /b 1

:found_service
echo [OK] Found MySQL service: %MYSQL_SERVICE%
echo.

REM Check if service is running
sc query %MYSQL_SERVICE% | findstr "RUNNING" >nul
if %errorlevel% equ 0 (
    echo [OK] MySQL service is running
) else (
    echo [INFO] MySQL service is not running. Starting...
    net start %MYSQL_SERVICE%
    if %errorlevel% equ 0 (
        echo [OK] MySQL service started successfully
    ) else (
        echo [ERROR] Failed to start MySQL service
        echo You may need to run this script as Administrator
        pause
        exit /b 1
    )
)

echo.
echo Step 2: Creating database...
echo.

REM Try to create database (without password first)
mysql -u root -e "CREATE DATABASE IF NOT EXISTS internallink_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;" 2>nul
if %errorlevel% equ 0 (
    echo [OK] Database created or already exists
) else (
    echo [INFO] Database creation requires password
    echo Please run manually:
    echo   mysql -u root -p ^< ..\server\init_db.sql
    echo.
    pause
    exit /b 0
)

echo.
echo Step 3: Creating tables...
echo.

cd ..\server
if exist init_db.sql (
    mysql -u root internallink_db < init_db.sql 2>nul
    if %errorlevel% equ 0 (
        echo [OK] Tables created successfully
    ) else (
        echo [INFO] Table creation may require password
        echo Please run manually:
        echo   mysql -u root -p ^< ..\server\init_db.sql
    )
) else (
    echo [WARNING] init_db.sql not found
)

cd ..\scripts

echo.
echo Step 4: Seeding database...
echo.

cd ..\server
if exist seed_db.py (
    echo Running seed script...
    py seed_db.py
    if %errorlevel% equ 0 (
        echo [OK] Database seeded successfully
        echo Default credentials: admin/admin
    ) else (
        echo [ERROR] Failed to seed database
        echo You may need to set MYSQL_PASSWORD environment variable
    )
) else (
    echo [WARNING] seed_db.py not found
)
cd ..\scripts

echo.
echo ========================================
echo Setup Complete!
echo ========================================
echo.
echo MySQL should now be configured.
echo You can start the server with: start_server.bat
echo.
pause

