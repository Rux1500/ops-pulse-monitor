from __future__ import annotations

import json
import subprocess
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parents[1]
TARGETS_PATH = ROOT_DIR / "data" / "targets.json"


def load_targets() -> dict[str, list[dict[str, Any]]]:
    with TARGETS_PATH.open("r", encoding="utf-8") as file:
        return json.load(file)


def check_service(target: dict[str, Any]) -> dict[str, Any]:
    unit = target["unit"]
    try:
        result = subprocess.run(
            ["systemctl", "is-active", unit],
            capture_output=True,
            text=True,
            timeout=2,
            check=False,
        )
        status = result.stdout.strip() or result.stderr.strip() or "unknown"
    except Exception as exc:
        status = "unavailable"
        return {**target, "status": status, "ok": False, "detail": str(exc)[:120]}

    return {
        **target,
        "status": status,
        "ok": status == "active",
        "detail": "systemd unit is active" if status == "active" else f"systemd returned {status}",
    }


def check_endpoint(target: dict[str, Any]) -> dict[str, Any]:
    started = time.perf_counter()
    code = 0
    error = ""
    try:
        request = urllib.request.Request(target["url"], headers={"User-Agent": "ops-pulse-monitor/0.1"})
        with urllib.request.urlopen(request, timeout=4) as response:
            code = int(response.status)
            response.read(1024)
    except urllib.error.HTTPError as exc:
        code = int(exc.code)
        error = exc.reason or "HTTP error"
    except Exception as exc:
        error = str(exc)[:140]
    latency_ms = round((time.perf_counter() - started) * 1000)
    ok = 200 <= code < 400
    degraded = ok and latency_ms > 900
    return {
        **target,
        "status_code": code,
        "latency_ms": latency_ms,
        "ok": ok,
        "degraded": degraded,
        "detail": "ok" if ok else error or "request failed",
    }


def build_incidents(services: list[dict[str, Any]], endpoints: list[dict[str, Any]]) -> list[dict[str, str]]:
    incidents: list[dict[str, str]] = []
    for service in services:
        if not service["ok"]:
            severity = "critical" if service.get("critical") else "warning"
            incidents.append({
                "severity": severity,
                "title": f"{service['name']} service is {service['status']}",
                "detail": f"Unit `{service['unit']}` did not report active state.",
            })
    for endpoint in endpoints:
        if not endpoint["ok"]:
            severity = "critical" if endpoint.get("critical") else "warning"
            incidents.append({
                "severity": severity,
                "title": f"{endpoint['name']} endpoint failed",
                "detail": f"HTTP {endpoint['status_code'] or 'n/a'} · {endpoint['detail']}",
            })
        elif endpoint.get("degraded"):
            incidents.append({
                "severity": "warning",
                "title": f"{endpoint['name']} latency is elevated",
                "detail": f"Latency {endpoint['latency_ms']}ms is above the 900ms watch threshold.",
            })
    if not incidents:
        incidents.append({"severity": "ok", "title": "All monitored systems are nominal", "detail": "No failing services or endpoints in the current scan."})
    return incidents[:8]


def build_snapshot() -> dict[str, Any]:
    targets = load_targets()
    services = [check_service(target) for target in targets.get("services", [])]
    endpoints = [check_endpoint(target) for target in targets.get("endpoints", [])]

    critical_services = [item for item in services if item.get("critical")]
    critical_endpoints = [item for item in endpoints if item.get("critical")]
    service_ok = sum(1 for item in services if item["ok"])
    endpoint_ok = sum(1 for item in endpoints if item["ok"])
    critical_failures = sum(1 for item in critical_services if not item["ok"]) + sum(1 for item in critical_endpoints if not item["ok"])
    degraded = sum(1 for item in endpoints if item.get("degraded"))
    avg_latency = round(sum(item["latency_ms"] for item in endpoints) / max(len(endpoints), 1))
    score = 100
    score -= critical_failures * 18
    score -= (len(services) - service_ok) * 8
    score -= (len(endpoints) - endpoint_ok) * 8
    score -= degraded * 4
    score -= max(0, avg_latency - 250) // 60
    score = max(0, min(100, int(score)))

    return {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "summary": {
            "health_score": score,
            "services_total": len(services),
            "services_ok": service_ok,
            "endpoints_total": len(endpoints),
            "endpoints_ok": endpoint_ok,
            "critical_failures": critical_failures,
            "degraded": degraded,
            "avg_latency_ms": avg_latency,
        },
        "services": services,
        "endpoints": endpoints,
        "incidents": build_incidents(services, endpoints),
    }
