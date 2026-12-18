@echo off
setlocal
cd /d "%~dp0autolab-web" || goto fail
where npm.cmd >nul 2>&1
if errorlevel 1 goto missing
echo AutoLab 1.2 - Yerel ornek garaj
if not exist node_modules\.bin\vite.cmd (
  echo Paketler yukleniyor. Ilk acilista internet gerekir.
  call npm.cmd ci --no-audit --no-fund
  if errorlevel 1 goto fail
)
echo Tarayicida Ornek garaji ac secenegine tikla.
call npm.cmd run dev -- --open
if errorlevel 1 goto fail
exit /b 0
:missing
echo Node.js ve npm bulunamadi. Node.js kurup tekrar dene.
pause
exit /b 1
:fail
echo Baslatilamadi. Yukaridaki hatayi ve KURULUM.md dosyasini kontrol et.
pause
exit /b 1
