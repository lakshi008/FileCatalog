@echo off
REM Starts the API + built UI on http://localhost:8000
cd /d %~dp0
call .venv\Scripts\activate.bat
cd backend
start "" http://localhost:8000
python -m uvicorn app.main:app --port 8000
