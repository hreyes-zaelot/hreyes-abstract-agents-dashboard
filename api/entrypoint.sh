#!/bin/sh

export PATH="/app/venv/bin:$PATH"

echo "Initializing database..."
python3 seed.py || echo "WARNING: seed.py failed (exit code $?), continuing anyway..."

echo "Starting server..."
exec gunicorn wsgi:app --bind "0.0.0.0:${PORT:-8080}" --workers 2
