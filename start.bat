@echo off
cd /d C:\Users\PC_USER\prompter
if exist .next rmdir /s /q .next
start "npm" cmd /k "cd /d C:\Users\PC_USER\prompter && if exist .next rmdir /s /q .next && npm run dev"
timeout /t 3 /nobreak > nul
start "ngrok" cmd /k "ngrok http 3000"
