@echo off
rem Opens OBS in offline recording mode. The other WebSocket port keeps the stream control panel away from this setup.
rem It applies to this launch only; your saved OBS WebSocket settings stay as they are.
set "OBS=%ProgramFiles%\obs-studio\bin\64bit"
if not exist "%OBS%\obs64.exe" echo OBS was not found in "%OBS%". & pause & exit /b 1
tasklist /FI "IMAGENAME eq obs64.exe" | find /I "obs64.exe" >nul
if not errorlevel 1 echo OBS is still open. Close it, then run this again. & pause & exit /b 1
start "" /D "%OBS%" "%OBS%\obs64.exe" --profile "BKRazy Offline" --collection "BKRazy Offline" --websocket_port 4466
