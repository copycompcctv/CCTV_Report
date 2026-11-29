@echo off
title Copy Computer - LAN Scanner
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
  py -3 lan-scanner-companion.py
) else (
  where python >nul 2>nul
  if %errorlevel%==0 (
    python lan-scanner-companion.py
  ) else (
    echo Python 3 belum terpasang.
    echo Install gratis dari https://www.python.org/downloads/windows/
    echo Saat instalasi, centang Add Python to PATH.
    pause
  )
)
pause
