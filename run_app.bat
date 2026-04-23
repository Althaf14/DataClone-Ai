@echo off
setlocal
title DataClone AI - Integrated Launcher

:: Check for backend directory
if not exist "backend" (
    echo [ERROR] Backend directory not found!
    pause
    exit /b 1
)

:: Check for frontend directory
if not exist "frontend" (
    echo [ERROR] Frontend directory not found!
    pause
    exit /b 1
)

echo ============================================================
echo           DataClone AI - Application Launcher
echo ============================================================
echo.
echo This script will launch the Backend and Frontend servers.
echo.

:: --- START BACKEND ---
echo [+] Starting Backend Server (FastAPI)...
echo     Terminal: DataClone AI Backend
start "DataClone AI Backend" cmd /k "cd /d %~dp0backend && venv312\Scripts\activate && python main.py"

:: Small delay to let the backend start and claim its port
timeout /t 3 /nobreak > nul

:: --- START FRONTEND ---
echo [+] Starting Frontend Server (Vite)...
echo     Terminal: DataClone AI Frontend
start "DataClone AI Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo ============================================================
echo  Servers are starting in separate windows.
echo.
echo  Backend:  http://localhost:8000
echo  Frontend: http://localhost:5173 (check terminal for details)
echo ============================================================
echo.
echo  Keep the separate windows open while using the app.
echo  Press any key to close this launcher.
pause > nul
