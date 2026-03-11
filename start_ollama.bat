@echo off
echo Starting Ollama with CORS enabled for localhost...

REM Allow cross-origin requests from any localhost port
set OLLAMA_ORIGINS=*

REM Check if Ollama is already running
tasklist /FI "IMAGENAME eq ollama.exe" 2>NUL | find /I "ollama.exe" >NUL
if %ERRORLEVEL% EQU 0 (
    echo Ollama is already running!
    echo If you're having issues, try: taskkill /IM ollama.exe /F
    pause
    exit /b 0
)

echo.
echo Starting Ollama server...
ollama serve
