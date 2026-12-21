@echo off
setlocal
cd /d "%~dp0autolab-web" || goto fail
echo AutoLab 1.3 - Temporary sample garage
if not exist node_modules\.bin\vite.cmd (
  call npm.cmd ci --no-audit --no-fund
  if errorlevel 1 goto fail
)
echo Choose Open demo garage in your browser.
call npm.cmd run dev -- --open
if errorlevel 1 goto fail
exit /b 0
:fail
echo Could not start the web client. Check Node.js, npm and INSTALL.md.
pause
exit /b 1
