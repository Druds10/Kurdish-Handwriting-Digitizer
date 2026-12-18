@echo off
REM Double-click this file to start the Kurdish Handwriting Digitizer.
REM Close this window (or press Ctrl + C) to stop the server.
cd /d "%~dp0"

if not exist ".venv\Scripts\python.exe" (
    echo First run: creating virtual environment and installing packages...
    python -m venv .venv
    .venv\Scripts\python.exe -m pip install -r requirements.txt
)

if not exist ".env" (
    echo WARNING: .env not found. Copying .env.example - add your GEMINI_API_KEY to .env
    copy .env.example .env >nul
)

start "" http://127.0.0.1:8000
.venv\Scripts\python.exe -m uvicorn backend.main:app --reload
pause
