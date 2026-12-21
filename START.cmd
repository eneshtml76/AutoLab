@echo off
setlocal
cd /d "%~dp0" || goto fail
echo AutoLab 1.3 - Local development
echo If upgrading, stop the API and back up your database before continuing.
pause
call dotnet tool restore || goto fail
cd AutoLab.Api || goto fail
dotnet build || goto fail
dotnet ef database update --no-build || goto fail
cd ..\autolab-web || goto fail
call npm.cmd ci --no-audit --no-fund || goto fail
cd ..\AutoLab.Api || goto fail
start "AutoLab API" cmd /k dotnet run --no-build --no-launch-profile --urls http://localhost:5098
cd ..\autolab-web || goto fail
call npm.cmd run dev -- --open
if errorlevel 1 goto fail
exit /b 0
:fail
echo Startup stopped. Read the error above and see INSTALL.md.
pause
exit /b 1
