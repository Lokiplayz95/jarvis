# PROJECT JARVIS

Personal AI assistant. Mobile-first PWA + FastAPI backend. Built milestone by milestone.

## Status: Milestone 1 (interface only)
Working: animated AI core, chat panel, voice input (browser speech recognition),
voice output test (browser speech synthesis), settings, local chat storage, installable PWA.
Not built yet: AI brain, memory engine, planning, Android actions, web research.

## Run with the backend (Replit, Render, any Python host)
    pip install -r requirements.txt
    uvicorn backend.main:app --host 0.0.0.0 --port 8000

## Run without a backend (GitHub Pages)
The `frontend/` folder is fully static. The included workflow
`.github/workflows/pages.yml` publishes it on every push to `main`.

## Folder layout
    backend/main.py        FastAPI app (serves frontend, /api/health)
    frontend/              PWA: index.html, css/, js/, sw.js, manifest, icon
    requirements.txt       Python dependencies
    .github/workflows/     GitHub Pages deployment

Never commit API keys. Later milestones read keys from environment variables on the backend only.
