@echo off
echo ========================================
echo MySQL Helper for InternalLink Project
echo ========================================
echo.

REM MySQL paths
set MYSQL_BIN="C:\Program Files\MySQL\MySQL Server 9.5\bin"
set MYSQL_SERVICE=MySQL95

echo Step 1: Checking MySQL service status...
echo.

sc query %MYSQL_SERVICE% | findstr "RUNNING" >nul
if %errorlevel% equ 0 (
    echo [OK] MySQL service is RUNNING
    goto :test_connection
) else (
    echo [INFO] MySQL service is NOT running
    echo.
    echo Attempting to start MySQL service...
    echo (This requires Administrator privileges)
    echo.
    net start %MYSQL_SERVICE%
    if %errorlevel% equ 0 (
        echo [OK] MySQL service started successfully!
        timeout /t 2 /nobreak >nul
    ) else (
        echo [ERROR] Failed to start MySQL service
        echo.
        echo Please run this script as Administrator, or start MySQL manually:
        echo   1. Open Services (services.msc)
        echo   2. Find "MySQL95"
        echo   3. Right-click and select "Start"
        echo.
        pause
        exit /b 1
    )
)

:test_connection

echo.
echo Step 2: Testing MySQL connection...
echo.

REM Check if password is set in environment
if defined MYSQL_PASSWORD (
    echo [INFO] Using MYSQL_PASSWORD from environment
    set MYSQL_PASS=%MYSQL_PASSWORD%
    goto :test_connection
)

REM Try to connect without password first
%MYSQL_BIN%\mysql.exe -u root -e "SELECT 1;" >nul 2>&1
if %errorlevel% equ 0 (
    echo [OK] MySQL connection successful (no password required)
    set MYSQL_PASS=
    goto :test_db
)

REM Try with password prompt
echo [INFO] MySQL requires a password
echo.
echo Please enter your MySQL root password:
echo (This is the password you set during MySQL installation)
echo (Or press Enter to try without password)
set /p MYSQL_PASS=

:test_connection

if "%MYSQL_PASS%"=="" (
    %MYSQL_BIN%\mysql.exe -u root -e "SELECT 1;" >nul 2>&1
) else (
    echo %MYSQL_PASS% | %MYSQL_BIN%\mysql.exe -u root -p -e "SELECT 1;" >nul 2>&1
)

if %errorlevel% equ 0 (
    echo [OK] MySQL connection successful!
    if not "%MYSQL_PASS%"=="" (
        echo.
        echo IMPORTANT: Set this password as environment variable:
        echo   set MYSQL_PASSWORD=%MYSQL_PASS%
        echo.
    )
    goto :test_db
) else (
    echo [ERROR] Cannot connect to MySQL
    echo.
    echo Possible issues:
    echo   1. Wrong password
    echo   2. MySQL user permissions
    echo.
    echo Try connecting manually:
    echo   "%MYSQL_BIN%\mysql.exe" -u root -p
    echo.
    pause
    exit /b 1
)

:test_db
echo.
echo Step 3: Checking database...
echo.

if "%MYSQL_PASS%"=="" (
    %MYSQL_BIN%\mysql.exe -u root -e "SHOW DATABASES LIKE 'internallink_db';" 2>nul | findstr internallink_db >nul
) else (
    %MYSQL_BIN%\mysql.exe -u root -p%MYSQL_PASS% -e "SHOW DATABASES LIKE 'internallink_db';" 2>nul | findstr internallink_db >nul
)

if %errorlevel% equ 0 (
    echo [OK] Database 'internallink_db' exists
) else (
    echo [INFO] Database 'internallink_db' does not exist
    echo Creating database...
    echo.
    
    if "%MYSQL_PASS%"=="" (
        %MYSQL_BIN%\mysql.exe -u root < ..\server\init_db.sql
    ) else (
        %MYSQL_BIN%\mysql.exe -u root -p%MYSQL_PASS% < ..\server\init_db.sql
    )
    
    if %errorlevel% equ 0 (
        echo [OK] Database created successfully
    ) else (
        echo [ERROR] Failed to create database
        echo Please run manually: mysql -u root -p ^< ..\server\init_db.sql
    )
)

echo.
echo Step 4: Seeding database...
echo.

cd ..\server
if "%MYSQL_PASS%"=="" (
    set MYSQL_PASSWORD=
) else (
    set MYSQL_PASSWORD=%MYSQL_PASS%
)

py seed_db.py
if %errorlevel% equ 0 (
    echo [OK] Database seeded successfully
    echo Default credentials: admin/admin
) else (
    echo [WARNING] Failed to seed database
    echo You may need to set MYSQL_PASSWORD environment variable
)
cd ..

echo.
echo ========================================
echo Setup Complete!
echo ========================================
echo.
echo MySQL is ready to use.
echo.
echo If you set a MySQL password, remember to set it when starting the server:
echo   set MYSQL_PASSWORD=your_password
echo   start_server.bat
echo.
pause

