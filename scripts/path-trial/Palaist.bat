@echo off
title RouteMaster izmeginajums
if not exist "%~dp0RouteMaster\index.html" (
  echo Vispirms izpako visu ZIP failu: labais klikskis, Extract All.
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serveris.ps1"
