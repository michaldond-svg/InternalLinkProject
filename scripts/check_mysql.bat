@echo off
echo ========================================
echo Checking MySQL Installation
echo ========================================
echo.

REM Check if MySQL command is available
where mysql >nul 2>&1
if %errorlevel% equ 0 (
    echo [OK] MySQL client is installed
    mysql --version
    echo.
) else (
    echo [ERROR] MySQL client not found in PATH
    echo.
    echo MySQL might be installed but not in PATH, or not installed at all.
    echo.
)

REM Check for common MySQL service names
echo Checking for MySQL services...
echo.

REM Try MySQL80 (common on Windows)
sc query MySQL80 >nul 2>&1
if %errorlevel% equ 0 (
    echo Found service: MySQL80
    sc query MySQL80 | findstr "STATE"
    echo.
    echo To start MySQL, run as Administrator:
    echo   net start MySQL80
    echo.
    goto :check_connection
)

REM Try MySQL (alternative name)
sc query MySQL >nul 2>&1
if %errorlevel% equ 0 (
    echo Found service: MySQL
    sc query MySQL | findstr "STATE"
    echo.
    echo To start MySQL, run as Administrator:
    echo   net start MySQL
    echo.
    goto :check_connection
)

REM Try MySQL57
sc query MySQL57 >nul 2>&1
if %errorlevel% equ 0 (
    echo Found service: MySQL57
    sc query MySQL57 | findstr "STATE"
    echo.
    echo To start MySQL, run as Administrator:
    echo   net start MySQL57
    echo.
    goto :check_connection
)

echo [WARNING] No MySQL service found with common names (MySQL80, MySQL, MySQL57)
echo.
echo MySQL might not be installed, or the service has a different name.
echo.
echo To find all services, run:
echo   sc query type= service state= all ^| findstr /i mysql
echo.

:check_connection
echo ========================================
echo Testing MySQL Connection
echo ========================================
echo.

REM Try to connect to MySQL
mysql -u root -e "SELECT 1;" >nul 2>&1
if %errorlevel% equ 0 (
    echo [SUCCESS] MySQL connection successful!
    echo.
    echo Checking if database exists...
    mysql -u root -e "SHOW DATABASES LIKE 'internallink_db';" 2>nul | findstr internallink_db >nul
    if %errorlevel% equ 0 (
        echo [OK] Database 'internallink_db' exists
    ) else (
        echo [INFO] Database 'internallink_db' does not exist yet
        echo Run: mysql -u root -p ^< ..\server\init_db.sql
    )
) else (
    echo [ERROR] Cannot connect to MySQL
    echo.
    echo Possible issues:
    echo   1. MySQL service is not running
    echo   2. MySQL password is required (use: mysql -u root -p)
    echo   3. MySQL is not installed
    echo.
    echo To install MySQL:
    echo   Download from: https://dev.mysql.com/downloads/mysql/
    echo   Or use: winget install Oracle.MySQL
    echo.
)

echo.
pause

