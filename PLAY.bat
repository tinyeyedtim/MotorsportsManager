@echo off
title Motorsports Manager
cd /d "%~dp0"
if exist "tools\node\node.exe" set "PATH=%~dp0tools\node;%PATH%"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is needed once to run the game from this folder. Get it free from https://nodejs.org
  pause
  exit /b 1
)
if exist "dist\index.html" goto play
echo First start: building the game. This takes about a minute.
if not exist "node_modules" call npm install
call npm run build
if not exist "dist\index.html" (
  echo The build did not finish. The messages above say why.
  pause
  exit /b 1
)
:play
node scripts\serve.mjs %*
pause
