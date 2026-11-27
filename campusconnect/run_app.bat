@echo off
title CampusConnect Server
echo ========================================================
echo       Starting CampusConnect Server on Port 5500
echo ========================================================
echo.
cd /d "%~dp0backend"
echo [1/2] Seeding initial database (if not present)...
python seed_data.py
echo.
echo [2/2] Starting Flask server & React SPA...
echo.
echo ========================================================
echo   Application URL: http://127.0.0.1:5500
echo   Inspect DSA:     http://127.0.0.1:5500/api/dsa/inspect
echo ========================================================
echo.
python app.py
pause
