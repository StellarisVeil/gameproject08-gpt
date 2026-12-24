@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在启动本地预览（已禁用缓存，改完刷新即最新）...
py "%~dp0tools\serve.py" 8124
pause