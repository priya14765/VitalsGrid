import unittest
from app.main import create_app
from app.scenario import generate


class WebTests(unittest.TestCase):
    def setUp(self): self.c = create_app().test_client()

    def test_index_health_and_headers(self):
        r = self.c.get("/")
        self.assertEqual(r.status_code, 200); self.assertIn("Content-Security-Policy", r.headers)
        self.assertEqual(self.c.get("/healthz").get_json(), {"status": "ok"})

    def test_scenario_endpoint(self):
        d = self.c.get("/api/scenario?seed=3").get_json()
        self.assertEqual(len(d["items"]), 72); self.assertEqual(self.c.get("/api/scenario?seed=x").status_code, 400)

    def test_plan_endpoint(self):
        s = generate(1); s.update(surge=1.9, delay=0)
        d = self.c.post("/api/plan", json=s).get_json()
        self.assertGreaterEqual(d["kpis"]["at_risk"], 3); self.assertTrue(d["transfers"][0]["explanation"])

    def test_plan_rejects_bad_input(self):
        for bad in [{}, {"items": [], "facs": []}, {"items": [{"f": 9, "burn": 1, "b": [{"q": 1, "e": 1}]}], "facs": [{"x": 0, "y": 0}]}]:
            self.assertEqual(self.c.post("/api/plan", json=bad).status_code, 400)
