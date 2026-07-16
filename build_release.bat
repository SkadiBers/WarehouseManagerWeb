@echo off
title Build Warehouse Manager Web 0.2
where dotnet >nul 2>nul
if errorlevel 1 (
  echo .NET SDK was not found.
  pause
  exit /b 1
)
if exist publish rmdir /s /q publish
dotnet publish -c Release -o publish
echo.
echo Build completed.
echo Ready folder: publish
echo.
pause
