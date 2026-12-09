"""Deterministic supply-chain engines: forecast, FEFO expiry, redistribution, procurement, explanation.

Rows look like {"m": medicine, "f": facility index, "burn": units/day, "cold": 0|1, "cost": USD,
"b": [{"id", "q", "e": days to expiry, "t"}]}. `s` is the demand-surge multiplier, `delay` is in days.
"""
from __future__ import annotations
import math
from typing import Dict, List, Optional

RISK_DAYS, DONOR_BUFFER_DAYS, TARGET_COVER_DAYS, SLA_HOURS = 7, 14, 21, 4


def stock(r) -> int: return sum(x["q"] for x in r["b"])
def eff(r, s: float) -> float: return r["burn"] * s
def days(r, s: float) -> float: return round(stock(r) / eff(r, s), 1)          # forecast engine


def waste(r, s: float) -> int:
    """Units that will expire unused when stock is consumed strictly earliest-expiry first (FEFO)."""
    prior = total = 0
    for x in sorted(r["b"], key=lambda x: x["e"]):
        total += max(0, round(x["q"] - max(0.0, eff(r, s) * x["e"] - prior)))
        prior += x["q"]
    return total


def status(r, s: float) -> str:
    if days(r, s) <= RISK_DAYS: return "Critical"
    if min(x["e"] for x in r["b"]) <= 30 or waste(r, s) > 0: return "Expiring Soon"
    return "Surplus" if days(r, s) > 45 else "Optimal"


def trajectory(r, s: float, points=(0, 3, 7, 14)) -> List[float]:
    return [round(max(0.0, stock(r) - eff(r, s) * d), 1) for d in points]


def distance_km(facs, a: int, b: int) -> int:
    return round(math.hypot(facs[a]["x"] - facs[b]["x"], facs[a]["y"] - facs[b]["y"]) * 0.3)


def _clamp(x: float) -> float: return max(0.0, min(1.0, x))


def build_transfer(items, ri: int, di: int, q: int, facs, s: float, delay: int) -> Dict:
    r, d = items[ri], items[di]
    left, lots = q, []
    for x in sorted(d["b"], key=lambda x: x["e"]):                              # FEFO lot selection
        u = min(left, x["q"])
        if u > 0: lots.append({"id": x["id"], "u": u, "e": x["e"], "t": x["t"]}); left -= u
    w = waste(d, s); saved = min(q, w)
    km = distance_km(facs, d["f"], r["f"]); hours = km / 45 + 0.4 + delay * 24
    donor_left = (stock(d) - q) / eff(d, s); sla_ok = hours <= SLA_HOURS
    parts = [40 * _clamp((8 - days(r, s)) / 4), 30 * (_clamp(saved / w) if w > 0 else .25),
             20 if sla_ok else 6, 10 * _clamp(.6 + (donor_left - DONOR_BUFFER_DAYS) / 25)]
    parts = [round(p) for p in parts]
    return {"recipient": ri, "donor": di, "medicine": r["m"], "qty": q, "lots": lots, "wastage_saved": saved,
            "wastage_usd": round(saved * r["cost"]), "km": km, "hours": round(hours, 1), "sla_ok": sla_ok,
            "cold_chain": bool(r["cold"]), "donor_cover_after": round(donor_left, 1),
            "buffer_ok": donor_left >= DONOR_BUFFER_DAYS, "score": sum(parts), "score_parts": parts,
            "max_qty": min(80, math.floor(stock(d) - eff(d, s) * DONOR_BUFFER_DAYS))}


def optimize(items, facs, s: float = 1.0, delay: int = 0) -> List[Dict]:
    """Match every deficit row with its best-scoring donor under the buffer, FEFO and SLA rules."""
    out = []
    for ri, r in enumerate(items):
        if days(r, s) > RISK_DAYS: continue
        best: Optional[Dict] = None
        for di, d in enumerate(items):
            if d["m"] != r["m"] or d["f"] == r["f"] or not (days(d, s) > TARGET_COVER_DAYS or waste(d, s) > 0): continue
            q = min(math.ceil(eff(r, s) * TARGET_COVER_DAYS - stock(r)), math.floor(stock(d) - eff(d, s) * DONOR_BUFFER_DAYS), 80)
            if q < 5: continue
            t = build_transfer(items, ri, di, q, facs, s, delay)
            if best is None or t["score"] > best["score"]: best = t
        if best: out.append(best)
    return sorted(out, key=lambda t: -t["score"])


def procure(items, lead: Dict[str, int], s: float = 1.0, delay: int = 0, incoming: Optional[Dict[str, int]] = None) -> List[Dict]:
    incoming = incoming or {}
    rows = []
    for m in dict.fromkeys(r["m"] for r in items):
        rs = [r for r in items if r["m"] == m]
        demand = sum(eff(r, s) * 14 for r in rs); safety = sum(eff(r, s) * 7 for r in rs)
        qty = max(0, math.ceil(demand + safety - sum(stock(r) for r in rs) - incoming.get(m, 0)))
        rows.append({"medicine": m, "order_qty": qty, "lead_days": lead.get(m, 3) + delay,
                     "gap": lead.get(m, 3) + delay > min(days(r, s) for r in rs)})
    return sorted(rows, key=lambda p: -p["order_qty"])


def kpis(items, s: float = 1.0) -> Dict:
    return {"tracked": len({r["m"] for r in items}), "at_risk": sum(days(r, s) <= RISK_DAYS for r in items),
            "expiring": sum(status(r, s) == "Expiring Soon" for r in items)}


def explain(items, t: Dict, facs, s: float = 1.0) -> List[str]:
    """Plain-English XAI: root cause, counterfactual, verification, net impact."""
    r, d = items[t["recipient"]], items[t["donor"]]
    after = round((stock(r) + t["qty"]) / eff(r, s), 1)
    return [f"Root cause: {r['m']} at {facs[r['f']]['n']} burns {eff(r, s):.1f}/day with {stock(r)} units, so {days(r, s)} days remain.",
            f"If ignored: stockout in {days(r, s)} days, while {facs[d['f']]['n']} would still waste {waste(d, s)} units.",
            f"Verification: FEFO lots {', '.join(l['id'] for l in t['lots'])}; {'2-8°C cold chain' if t['cold_chain'] else 'ambient transit'}, "
            f"{t['km']} km, {t['hours']} h ({'within' if t['sla_ok'] else 'breaching'} the {SLA_HOURS} h SLA).",
            f"Net impact: runway {days(r, s)} → {after} days; ${t['wastage_usd']:,} wastage prevented; donor keeps {t['donor_cover_after']} days."]
