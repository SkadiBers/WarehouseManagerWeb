@echo off
title Warehouse Manager Web 2.2.0
cd /d "%~dp0"
set "WM_DOTNET=dotnet"
if exist "..\.dotnet10\dotnet.exe" set "WM_DOTNET=..\.dotnet10\dotnet.exe"
if not "%WM_DOTNET%"=="dotnet" goto :launch
where dotnet >nul 2>nul
if errorlevel 1 (
  echo.
  echo .NET SDK was not found.
  echo Install .NET 10 SDK, then run this file again.
  echo.
  pause
  exit /b 1
)
:launch
echo.
echo ============================================
echo   Warehouse Manager Web 2.2.0
echo ============================================
echo.
echo The site will open at:
echo http://127.0.0.1:5080
echo.
echo Keep this window open while using the site.
echo Press Ctrl+C to stop the server.
echo.
start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 3; Start-Process 'http://127.0.0.1:5080/index.html?v=2.2.0'"
if exist "publish_2.2.0\WarehouseManagerWeb.dll" (
  "%WM_DOTNET%" "publish_2.2.0\WarehouseManagerWeb.dll" --contentRoot "%CD%\publish_2.2.0" --urls http://127.0.0.1:5080
) else (
  "%WM_DOTNET%" run --urls http://127.0.0.1:5080
)
pause
