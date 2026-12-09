import unittest
from app import engine
from app.scenario import generate, MEDS

FACS = [{"n": "A", "x": 0, "y": 0}, {"n": "B", "x": 100, "y": 0}, {"n": "C", "x": 200, "y": 0}]
def row(m, f, burn, lots, cold=0, cost=10):
    return {"m": m, "f": f, "burn": burn, "cold": cold, "cost": cost, "b": [{"id": f"L{i}", "q": q, "e": e, "t": "x"} for i, (q, e) in enumerate(lots)]}


class EngineTests(unittest.TestCase):
    def test_days_until_stockout(self):
        self.assertEqual(engine.days(row("X", 0, 1.25, [(5, 200)]), 1), 4.0)
        self.assertEqual(engine.days(row("X", 0, 1.25, [(5, 200)]), 2), 2.0)

    def test_silent_expiry_trap(self):
        r = row("X", 1, 1.5, [(60, 22), (40, 150)])
        self.assertEqual(engine.waste(r, 1), 27)          # 60 - 1.5 * 22
        self.assertEqual(engine.status(r, 1), "Expiring Soon")

    def test_fefo_allocates_earliest_batch_first_and_donor_keeps_buffer(self):
        items = [row("X", 0, 1.25, [(5, 200)]), row("X", 1, 1.5, [(40, 150), (60, 22)]), row("X", 2, 1, [(20, 120)])]
        t = engine.optimize(items, FACS)[0]
        self.assertEqual(t["lots"][0]["e"], 22)
        self.assertTrue(t["buffer_ok"]); self.assertGreaterEqual(t["donor_cover_after"], 14)
        self.assertTrue(0 <= t["score"] <= 100 and sum(t["score_parts"]) == t["score"])

    def test_sla_breach_lowers_score(self):
        items = [row("X", 0, 1.25, [(5, 200)]), row("X", 1, 1.5, [(100, 22)])]
        ok, late = engine.optimize(items, FACS)[0], engine.optimize(items, FACS, delay=2)[0]
        self.assertTrue(ok["sla_ok"]); self.assertFalse(late["sla_ok"]); self.assertLess(late["score"], ok["score"])

    def test_procurement_formula(self):
        items = [row("Y", 0, 2, [(10, 90)]), row("Y", 1, 1, [(10, 90)])]
        p = engine.procure(items, {"Y": 3}, incoming={"Y": 5})[0]
        self.assertEqual(p["order_qty"], 3 * 14 + 3 * 7 - 20 - 5)   # demand + safety - stock - incoming

    def test_generated_scenario_has_edge_cases_and_is_deterministic(self):
        a, b = generate(7), generate(7)
        self.assertEqual(a, b); self.assertNotEqual(a["brand"] + str(a["items"][0]), generate(8)["brand"] + str(generate(8)["items"][0]))
        self.assertEqual(len(a["items"]), len(MEDS) * 3)
        k = engine.kpis(a["items"])
        self.assertEqual(k["tracked"], 24); self.assertGreaterEqual(k["at_risk"], 3); self.assertGreaterEqual(k["expiring"], 2)
        self.assertTrue(engine.optimize(a["items"], a["facs"]))

    def test_explain_has_four_parts(self):
        s = generate(1); t = engine.optimize(s["items"], s["facs"])[0]
        self.assertEqual(len(engine.explain(s["items"], t, s["facs"])), 4)
