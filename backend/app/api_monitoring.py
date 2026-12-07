from collections import deque
from datetime import datetime, timezone
from threading import Lock

_events = deque(maxlen=5000)
_lock = Lock()

def record_request(path: str, method: str, status_code: int, duration_ms: float):
    if path.startswith("/api/health") or path.startswith("/docs") or path.startswith("/openapi"):
        return
    with _lock:
        _events.append({"path": path, "method": method, "status_code": int(status_code), "duration_ms": round(float(duration_ms), 2), "at": datetime.now(timezone.utc).isoformat()})

def get_metrics():
    with _lock:
        rows = list(_events)
    total = len(rows)
    errors = sum(1 for r in rows if r["status_code"] >= 400)
    average = round(sum(r["duration_ms"] for r in rows) / total, 2) if total else 0
    return {"requests_since_restart": total, "average_response_time_ms": average, "error_count": errors, "error_rate_percent": round(errors * 100 / total, 2) if total else 0, "sample_window": "last 5000 API requests since server start"}
