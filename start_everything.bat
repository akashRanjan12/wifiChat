@echo off
echo ========================================
echo WiFi Chat - Complete Startup
echo ========================================
echo.

REM Kill any existing Python processes
echo Stopping existing servers...
taskkill /F /IM python.exe >nul 2>&1
timeout /t 2 /nobreak >nul

REM Start Chat Server
echo Starting Chat Server (port 8765)...
start "WiFi Chat Server" cmd /k "cd /d "%~dp0server" && python server.py"

REM Wait for server to initialize
echo Waiting for server to start...
timeout /t 3 /nobreak >nul

REM Start HTTP Server for client files
echo Starting Web Server (port 8000)...
start "WiFi Chat Web" cmd /k "cd /d "%~dp0client" && python -m http.server 8000"

REM Wait a moment
timeout /t 2 /nobreak >nul

echo.
echo ========================================
echo ✅ SERVERS STARTED SUCCESSFULLY!
echo ========================================
echo.
echo Open browser and connect with:
echo Server IP: 10.232.89.10
echo.
echo Press any key to open browser...
pause >nul

REM Open browser
start http://localhost:8000

echo.
echo If connection fails, check:
echo 1. Server is running (check terminal window)
echo 2. Firewall allows port 8765
echo 3. Correct IP address
echo.
pause