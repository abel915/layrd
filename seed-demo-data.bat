@echo off
rem Adds demo orders, customers, wholesale, reviews etc. to your Firebase project (all tagged demo).
rem Undo with remove-demo-data.bat
cd /d "%~dp0"
call npx tsx --env-file=.env.local scripts\seed-demo-data.mts
pause
