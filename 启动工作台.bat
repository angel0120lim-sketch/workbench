@echo off
chcp 65001 >nul
title 我的工作台
cd /d "%~dp0"
echo.
echo  ======================================
echo       我的工作台 正在启动...
echo  ======================================
echo.
echo  浏览器即将打开 http://localhost:8090
echo  不要关闭这个窗口！关了工作台就打不开了。
echo  用完后关闭这个窗口即可。
echo.
start http://localhost:8090
python -m http.server 8090
pause
