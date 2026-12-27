@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
 echo Install Node.js 24 first.
 pause
 exit /b 1
)
if not exist node_modules\esbuild (
 call npm.cmd ci
 if errorlevel 1 (
 pause
 exit /b 1
 )
)
echo Open http://localhost:3000 after Ready appears. Save the first-run password.
call npm.cmd start
pause
