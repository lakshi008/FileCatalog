#!/usr/bin/env bash
# One-time setup on macOS / Linux. Needs Python 3.10+ and Node.js 18+.
set -e
cd "$(dirname "$0")"
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r backend/requirements.txt
[ -f backend/.env ] || cp backend/.env.example backend/.env
python scripts/make_sample_data.py
(cd frontend && npm install && npm run build)
echo "Setup complete. Start PostgreSQL (docker compose up -d) and then run: ./run.sh"
