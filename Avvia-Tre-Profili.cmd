@echo off
setlocal
cd /d "%~dp0" || exit /b 1
for %%P in (1 2 3) do start "Imperium - Profilo %%P" cmd.exe /d /k node pc\agent.mjs %%P
