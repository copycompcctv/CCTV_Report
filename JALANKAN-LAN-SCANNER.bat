@echo off
title Copy Computer - LAN Scanner (Source Mode)
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
  py -3 lan-scanner-companion.py
) else (
  where python >nul 2>nul
  if %errorlevel%==0 (
    python lan-scanner-companion.py
  ) else (
    echo Python 3 tidak ditemukan. Untuk penggunaan biasa, unduh CopyComputerNetworkBridge.exe dari GitHub Releases.
    echo https://github.com/copycompcctv/CCTV_Report/releases/tag/network-bridge-v1
    pause
  )
)
pause
