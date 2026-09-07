@echo off
title Build Warehouse Manager Web 1.1.0
where dotnet >nul 2>nul
if errorlevel 1 (
  echo .NET SDK was not found.
  pause
  exit /b 1
)
if exist publish_1.1.0 rmdir /s /q publish_1.1.0
set BUILD_TEMP=%TEMP%\WarehouseManagerWebBuild_1_1_0
dotnet publish -c Release -o publish_1.1.0 /p:BaseIntermediateOutputPath="%BUILD_TEMP%\obj\" /p:BaseOutputPath="%BUILD_TEMP%\bin\"
if errorlevel 1 (
  echo Build failed.
  pause
  exit /b 1
)
copy /Y "publish_1.1.0\WarehouseManagerWeb.exe" "WarehouseManagerWeb.exe" >nul
copy /Y "publish_1.1.0\WarehouseManagerWeb.dll" "WarehouseManagerWeb.dll" >nul
copy /Y "publish_1.1.0\WarehouseManagerWeb.deps.json" "WarehouseManagerWeb.deps.json" >nul
copy /Y "publish_1.1.0\WarehouseManagerWeb.runtimeconfig.json" "WarehouseManagerWeb.runtimeconfig.json" >nul
if errorlevel 1 (
  echo Failed to refresh the convenient launch files.
  pause
  exit /b 1
)
echo.
echo Build completed.
echo Ready folder: publish_1.1.0
echo.
pause
