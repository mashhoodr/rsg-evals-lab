@echo off
rem Runs the lab tool with whichever runtime this machine has: Node, Bun, Deno, then Python.
cd /d "%~dp0"
where node >nul 2>nul && (node tools\lab.mjs %* & exit /b)
where bun >nul 2>nul && (bun tools\lab.mjs %* & exit /b)
where deno >nul 2>nul && (deno run -A tools\lab.mjs %* & exit /b)
py -c "import sys" >nul 2>nul && (py tools\lab.py %* & exit /b)
python -c "import sys" >nul 2>nul && (python tools\lab.py %* & exit /b)
echo No runtime found. Install Node.js (https://nodejs.org) or Python (https://python.org), then run lab doctor again.
exit /b 1
