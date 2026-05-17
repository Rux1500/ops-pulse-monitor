# Ops Pulse Monitor

![Python](https://img.shields.io/badge/python-3.11+-blue.svg)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)

SRE-style observability dashboard for VPS services. Safe systemd checks, HTTP latency probes, composite health score, degradation finder, and incident summary — all read-only, no secrets exposed.

## 🟢 Live demo

| What | Where |
|---|---|
| Live demo | **http://89.167.48.92:8012** |
| Health probe | http://89.167.48.92:8012/api/health |

Watch 7 services and 7 endpoints in one cockpit, with live health scoring and degradation timeline.

## What it does

- Checks whitelisted systemd services
- Checks HTTP endpoints and latency
- Computes fleet health score
- Builds incident/degraded-state summary
- Provides RU/EN language toggle and dark/light theme
- Exposes a static dashboard and FastAPI endpoints

## Stack

- FastAPI
- Pydantic
- Vanilla HTML/CSS/JS
- systemd + HTTP checks

## Run locally

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8012
```

On Windows local runs, systemd checks will show unavailable; on VPS they report real unit state.

## API

- `GET /api/health`
- `GET /api/targets`
- `GET /api/snapshot`

## Production

Live demo: `http://89.167.48.92:8012`
