@echo off
chcp 65001 >nul
cd /d "%~dp0"
rem 8124 上已经有带 no-store 的预览服务就直接打开，否则重新拉一个（会自己找空端口并打开浏览器）
powershell -NoProfile -Command "try{(Invoke-WebRequest -UseBasicParsing http://127.0.0.1:8124/index.html -TimeoutSec 2)|Out-Null; Start-Process 'http://127.0.0.1:8124/index.html'; exit 0}catch{exit 1}"
if errorlevel 1 (
  echo 正在启动本地预览服务（已禁用缓存）...
  start "" /b py "%~dp0tools\serve.py" 8124
)
exit