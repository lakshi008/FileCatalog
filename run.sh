#!/usr/bin/env bash
# Starts the API + built UI on http://localhost:8000
cd "$(dirname "$0")"
source .venv/bin/activate
cd backend
exec python -m uvicorn app.main:app --port 8000
