from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles

from app.monitor import build_snapshot, load_targets

ROOT_DIR = Path(__file__).resolve().parents[1]
STATIC_DIR = ROOT_DIR / "static"

app = FastAPI(title="Ops Pulse Monitor", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


@app.get("/")
async def index() -> HTMLResponse:
    html = (STATIC_DIR / "index.html").read_text(encoding="utf-8")
    initial_data = json.dumps(build_snapshot(), ensure_ascii=False)
    return HTMLResponse(
        html.replace("__INITIAL_DATA__", initial_data),
        headers={"Cache-Control": "no-store, max-age=0"},
    )


@app.get("/api/health")
async def health() -> dict[str, Any]:
    snapshot = build_snapshot()
    return {"status": "ok", "score": snapshot["summary"]["health_score"], "generated_at": snapshot["generated_at"]}


@app.get("/api/targets")
async def targets() -> dict[str, list[dict[str, Any]]]:
    return load_targets()


@app.get("/api/snapshot")
async def snapshot() -> dict[str, Any]:
    return build_snapshot()
