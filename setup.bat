@echo off
REM One-time setup on Windows. Needs Python 3.10+ and Node.js 18+.
cd /d %~dp0
python -m venv .venv || goto :err
call .venv\Scripts\activate.bat
python -m pip install --upgrade pip
pip install -r backend\requirements.txt || goto :err
if not exist backend\.env copy backend\.env.example backend\.env
python scripts\make_sample_data.py
cd frontend
call npm install || goto :err
call npm run build || goto :err
cd ..
echo.
echo Setup complete. Start PostgreSQL (docker compose up -d) and then run: run.bat
goto :eof
:err
echo Setup failed - see the error above.
exit /b 1
