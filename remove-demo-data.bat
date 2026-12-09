@echo off
rem Removes everything seed-demo-data.bat added (only documents tagged demo).
cd /d "%~dp0"
call npx tsx --env-file=.env.local scriptsemove-demo-data.mts
pause
