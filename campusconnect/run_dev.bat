@echo off
title CampusConnect Development Launcher
echo Starting Backend and Frontend concurrently...
start "CampusConnect Backend (Port 5500)" cmd /k "cd /d "%~dp0backend" && python app.py"
start "CampusConnect Frontend (Port 3000)" cmd /k "cd /d "%~dp0frontend" && npm.cmd run dev"
echo Both servers have been launched!
echo Open http://localhost:3000 in your browser.
pause
