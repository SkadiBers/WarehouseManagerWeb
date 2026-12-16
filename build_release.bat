@echo off
title Build Warehouse Manager Web 2.2.0
cd /d "%~dp0"
set "WM_DOTNET=dotnet"
if exist "..\.dotnet10\dotnet.exe" set "WM_DOTNET=..\.dotnet10\dotnet.exe"
if not "%WM_DOTNET%"=="dotnet" goto :publish
where dotnet >nul 2>nul
if errorlevel 1 (
  echo .NET SDK was not found.
  pause
  exit /b 1
)
:publish
"%WM_DOTNET%" publish -c Release -o publish_2.2.0
if errorlevel 1 (
  echo Build failed.
  pause
  exit /b 1
)
echo.
echo Build completed.
echo Ready folder: publish_2.2.0
echo.
pause
