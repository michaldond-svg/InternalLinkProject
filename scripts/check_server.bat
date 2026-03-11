@echo off
echo ========================================
echo Checking if server is running...
echo ========================================
echo.

REM Try to connect to the health endpoint
curl -s http://localhost:5000/api/health >nul 2>&1
if %errorlevel% equ 0 (
    echo [SUCCESS] Server is REACHABLE on localhost:5000
    echo.
    curl http://localhost:5000/api/health
    echo.
    exit /b 0
) else (
    echo [ERROR] Server is NOT reachable on localhost:5000
    echo.
    echo The server is not running. Please start it with:
    echo   ..\start_server.bat
    echo   OR
    echo   cd ..\server ^&^& python app.py
    echo.
    
    REM Check if port is listening
    echo Checking if port 5000 is in use...
    netstat -an | findstr :5000 >nul 2>&1
    if %errorlevel% equ 0 (
        echo Port 5000 is in use, but server is not responding.
        echo There might be another application using this port.
    ) else (
        echo Port 5000 is not listening.
    )
    echo.
    pause
    exit /b 1
)

