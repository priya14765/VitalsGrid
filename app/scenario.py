"""Seeded procedural scenario generator: same seed, same hospital network."""
from __future__ import annotations
import random

# (name, cold-chain, unit cost USD, base daily burn)
MEDS = [("Insulin Glargine",1,42,3),("Amoxicillin 500mg",0,.6,14),("Oxytocin",1,18,2),("Ceftriaxone",0,3.2,9),
        ("Salbutamol",0,2.4,8),("Paracetamol IV",0,1.1,12),("Heparin",0,6,5),("Adrenaline",0,9,3),("Morphine",0,12,2),
        ("ORS Sachets",0,.3,20),("Metformin",0,.2,16),("Atorvastatin",0,.4,10),("Rabies Vaccine",1,28,2),
        ("Tetanus Toxoid",1,5,4),("Dexamethasone",0,1.8,6),("Ondansetron",0,1.4,7),("Furosemide",0,.9,6),
        ("Hydrocortisone",0,2.6,4),("Omeprazole",0,.5,11),("Azithromycin",0,1.9,9),("Diazepam",0,2,3),
        ("Lidocaine",0,1.2,5),("Gentamicin",0,1.6,6),("Antivenom",1,95,1)]
FACILITIES = [("Riverside General","Northgate Clinic","Harbor Medical"),("St. Aria Hospital","Hillcrest District","Lakeshore Care"),
              ("Metro Central","Eastfield Health","Valley Community")]
POS = [(110,200),(320,90),(500,225),(430,50)]
BRANDS = ["DoseGuard","VitalsGrid","RxPulse","CureFlow","MediMesh","CarePulse"]
TAGS = ["Predict • Plan • Prevent","Every dose, on time","Zero stockouts, zero waste"]


def generate(seed: int) -> dict:
    R = random.Random(seed)
    names = R.choice(FACILITIES)
    pick = R.choice(BRANDS)
    brand = ("DoseGuard" if seed == 1 else pick) + " AI"
    items, lead = [], {}
    for i, (m, cold, cost, base) in enumerate(MEDS):
        lead[m] = R.randint(2, 5)
        temp = "2-8°C" if cold else "15-25°C"
        for f in range(3):
            burn = round(base * (1.2, .8, 1)[f] * (.7 + R.random() * .6), 2)
            qty = round(burn * (16 + R.random() * 50)); q1 = round(qty * .35)
            items.append({"m": m, "f": f, "burn": burn, "cold": cold, "cost": cost, "b": [
                {"id": f"BX-{100+i*3+f}", "q": q1, "e": R.randint(35, 119), "t": temp},
                {"id": f"BY-{100+i*3+f}", "q": qty - q1, "e": R.randint(150, 349), "t": temp}]})
    ix = list(range(len(MEDS))); R.shuffle(ix); s0, s1, s2, s3 = ix[:4]
    it = lambda mi, f: items[mi * 3 + f]

    def put(r, burn, lots):  # replace a row's batches, keeping its first batch id and temperature
        first = r["b"][0]; r["burn"] = burn
        r["b"] = [{"id": (r["b"][k] if k < len(r["b"]) else first)["id"], "q": q, "e": e, "t": first["t"]} for k, (q, e) in enumerate(lots)]

    # Guaranteed edge cases: a silent expiry trap (60 units, 22 days, 1.5/day) beside a 4-day stockout.
    put(it(s0, 0), 1.25, [(5, 200)]); put(it(s0, 1), 1.5, [(60, 22), (40, 150)]); put(it(s0, 2), .9, [(20, 120)])
    r = it(s1, 2); put(r, r["burn"], [(round(r["burn"] * 3.5), 90)])
    r = it(s1, 1); put(r, r["burn"], [(round(r["burn"] * 45), 160)])
    r = it(s2, 1); put(r, r["burn"], [(round(r["burn"] * 5), 90)])
    r = it(s2, 0); put(r, r["burn"], [(round(r["burn"] * 40), 170)])
    put(it(s3, 2), 1.5, [(50, 20), (70, 200)]); put(it(s3, 0), 4, [(30, 150)])
    return {"seed": seed, "brand": brand, "tag": R.choice(TAGS), "hero": "The Last-Mile Healthcare Crisis",
            "sub": "Preventing Essential Medicine Stockouts Before They Happen — a clinical digital twin that predicts shortages, intercepts expiry waste and redistributes medicine intelligently.",
            "facs": [{"n": n, "x": POS[i][0], "y": POS[i][1]} for i, n in enumerate(names)], "items": items, "lead": lead}
