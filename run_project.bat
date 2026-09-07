@echo off
title Warehouse Manager Web 1.1.0
where dotnet >nul 2>nul
if errorlevel 1 (
  echo.
  echo .NET SDK was not found.
  echo Install .NET 8 SDK, then run this file again.
  echo.
  pause
  exit /b 1
)
echo.
echo ============================================
echo   Warehouse Manager Web 1.1.0
echo ============================================
echo.
echo The site will open at:
echo http://localhost:5080
echo.
echo Keep this window open while using the site.
echo Press Ctrl+C to stop the server.
echo.
start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 3; Start-Process 'http://localhost:5080'"
if exist "publish_1.1.0\WarehouseManagerWeb.dll" (
  dotnet "publish_1.1.0\WarehouseManagerWeb.dll" --urls http://localhost:5080
) else (
  dotnet run --urls http://localhost:5080
)
pause
