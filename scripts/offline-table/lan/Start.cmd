@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>&1 || (echo Для игры по Wi-Fi нужен Node.js 22 или новее. Для игры с диска откройте index.html. & pause & exit /b 1)
node lighthouse.mjs
pause
