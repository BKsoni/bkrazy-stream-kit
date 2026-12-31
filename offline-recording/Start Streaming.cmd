@echo off
rem Opens OBS in streaming mode. If you rename your streaming profile or scene collection, change the two names below.
set "OBS=%ProgramFiles%\obs-studio\bin\64bit"
if not exist "%OBS%\obs64.exe" echo OBS was not found in "%OBS%". & pause & exit /b 1
tasklist /FI "IMAGENAME eq obs64.exe" | find /I "obs64.exe" >nul
if not errorlevel 1 echo OBS is still open. Close it, then run this again. & pause & exit /b 1
start "" /D "%OBS%" "%OBS%\obs64.exe" --profile "Horizontal" --collection "STREAMING"
