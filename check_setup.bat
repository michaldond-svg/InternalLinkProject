@echo off
echo ========================================
echo CloudStorage Setup Diagnostic
echo ========================================
echo.

echo [1] Checking Python installation...
python --version 2>nul
if %errorlevel% equ 0 (
    echo     ✓ Python found (python command)
    set PYTHON_CMD=python
    goto :check_py_launcher
)

py --version 2>nul
if %errorlevel% equ 0 (
    echo     ✓ Python found (py launcher)
    set PYTHON_CMD=py
    goto :check_dependencies
)

python3 --version 2>nul
if %errorlevel% equ 0 (
    echo     ✓ Python found (python3 command)
    set PYTHON_CMD=python3
    goto :check_dependencies
)

echo     ✗ Python NOT FOUND!
echo     Please install Python from https://www.python.org/downloads/
echo     Make sure to check "Add Python to PATH" during installation
goto :end

:check_py_launcher
py --version 2>nul
if %errorlevel% equ 0 echo     ✓ Python launcher py is also available

:check_dependencies
echo.
echo [2] Checking Python dependencies...
%PYTHON_CMD% -c "import flask; print('  ✓ Flask installed')" 2>nul || echo     ✗ Flask NOT installed
%PYTHON_CMD% -c "import pymysql; print('  ✓ PyMySQL installed')" 2>nul || echo     ✗ PyMySQL NOT installed
%PYTHON_CMD% -c "import flask_cors; print('  ✓ Flask-CORS installed')" 2>nul || echo     ✗ Flask-CORS NOT installed
%PYTHON_CMD% -c "import jwt; print('  ✓ PyJWT installed')" 2>nul || echo     ✗ PyJWT NOT installed

echo.
echo [3] Checking MySQL connection...
echo     Note: Make sure MySQL is running and database 'internallink_db' exists
echo     You can create it by running: mysql -u root -p < server\init_db.sql

echo.
echo [4] Checking project structure...
if exist server\app.py (
    echo     ✓ server\app.py found
) else (
    echo     ✗ server\app.py NOT found
)

if exist client\login.html (
    echo     ✓ client\login.html found
) else (
    echo     ✗ client\login.html NOT found
)

if exist requirements.txt (
    echo     ✓ requirements.txt found
) else (
    echo     ✗ requirements.txt NOT found
)

echo.
echo ========================================
echo Diagnostic complete!
echo ========================================
echo.
echo If you see any ✗ errors above, please fix them before running the server.
echo.
echo To install dependencies, run:
echo     pip install -r requirements.txt
echo.
echo To set up MySQL database, run:
echo     mysql -u root -p ^< server\init_db.sql
echo     python server\seed_db.py
echo.
echo Make sure MySQL is running and the database is created before starting the server.
echo.

:end
pause

