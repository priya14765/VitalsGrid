"""Flask app: the digital-twin page plus a small JSON API backed by the deterministic engines."""
from __future__ import annotations
from typing import Any, Tuple
from pathlib import Path
from flask import Flask, jsonify, request, send_from_directory
from werkzeug.middleware.proxy_fix import ProxyFix
from . import engine
from .scenario import generate

CSP = ("default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
       "font-src https://fonts.gstatic.com; script-src 'self'; script-src-attr 'unsafe-inline'; "
       "connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'")


def _error(message: str, status: int) -> Tuple[Any, int]:
    return jsonify({"error": message}), status


def parse_state(data: Any):
    """Validate the posted network state. Raises ValueError with a user-readable message."""
    if not isinstance(data, dict) or not isinstance(data.get("items"), list) or not isinstance(data.get("facs"), list):
        raise ValueError("Send JSON with 'items' and 'facs' lists.")
    if not 0 < len(data["items"]) <= 500 or not 1 <= len(data["facs"]) <= 6:
        raise ValueError("Between 1 and 500 items and 1 to 6 facilities are allowed.")
    try:
        for r in data["items"]:
            if not (0 <= int(r["f"]) < len(data["facs"])) or float(r["burn"]) <= 0 or not r["b"]: raise ValueError
            for x in r["b"]: float(x["q"]); float(x["e"])
        for f in data["facs"]: float(f["x"]); float(f["y"])
        s, delay = float(data.get("surge", 1)), int(data.get("delay", 0))
    except (KeyError, TypeError, ValueError):
        raise ValueError("Each item needs f, burn > 0 and batches; each facility needs x and y.")
    if not 0.1 <= s <= 5 or not 0 <= delay <= 14: raise ValueError("surge must be 0.1 to 5 and delay 0 to 14 days.")
    return data["items"], data["facs"], s, delay


def create_app() -> Flask:
    dist_dir = Path(__file__).resolve().parent.parent / "dist"
    app = Flask(__name__, static_folder=str(dist_dir / "assets"), static_url_path="/assets")
    app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1)

    @app.after_request
    def security_headers(resp):
        resp.headers["Content-Security-Policy"] = CSP
        resp.headers["X-Content-Type-Options"] = "nosniff"
        resp.headers["Referrer-Policy"] = "no-referrer"
        return resp

    @app.get("/")
    def index(): return send_from_directory(dist_dir, "index.html")

    @app.get("/healthz")
    def healthz(): return jsonify({"status": "ok"})

    @app.get("/api/scenario")
    def scenario():
        try: seed = int(request.args.get("seed", 1))
        except ValueError: return _error("seed must be an integer.", 400)
        return jsonify(generate(seed))

    @app.post("/api/plan")
    def plan():
        try: items, facs, s, delay = parse_state(request.get_json(silent=True))
        except ValueError as exc: return _error(str(exc), 400)
        transfers = engine.optimize(items, facs, s, delay)
        for t in transfers: t["explanation"] = engine.explain(items, t, facs, s)
        return jsonify({"kpis": engine.kpis(items, s), "transfers": transfers, "procurement": engine.procure(items, data_lead(request), s, delay)[:8]})

    def data_lead(req): return (req.get_json(silent=True) or {}).get("lead") or {}
    return app


app = create_app()
