"""
PROJECT JARVIS - Backend (Milestone 1)

What this does right now:
  * Serves the frontend (the PWA) from ../frontend
  * Exposes GET /api/health so the interface can show real backend status

What it does NOT do yet (arrives in later milestones):
  * AI chat, memory, tools, research. There are no fake endpoints for them.

Run from the project root:
  uvicorn backend.main:app --host 0.0.0.0 --port 8000
"""
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles

APP_VERSION = "0.1.0"
MILESTONE = 1

BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"

app = FastAPI(title="JARVIS", version=APP_VERSION)


@app.middleware("http")
async def no_store_for_api(request: Request, call_next):
    """Health data must never be cached by the browser."""
    response = await call_next(request)
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "name": "JARVIS",
        "version": APP_VERSION,
        "milestone": MILESTONE,
    }


# Mounted last so /api/* routes take priority over static files.
app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")