# DoseGuard: Clinical Supply-Chain Digital Twin

Predict medicine stockouts, intercept batch-level expiry waste (FEFO) and redistribute stock across hospitals
before shortages happen. Built in the same shape as the GitHub Roast and Rescue project: a Flask app, a
deterministic engine (no AI needed for the numbers), tests, a Dockerfile for Cloud Run, and a strict CSP.

## What it does

- **Dual-mode workspace:** *Auto-Generate* builds a seeded hospital network (brand, 3 facilities, 24 medicines) with guaranteed
  stockout and expiry traps, plus **Re-Roll**. *Custom User Input* (Workspace Studio) edits brand, hero copy, facilities and a
  batch-level CSV that can be uploaded or downloaded.
- **FEFO batch ledger:** per-lot quantity, expiry and storage temperature; flags silent expiry traps (60 units, 22 days, 1.5/day
  means 27 units expire unused).
- **Transfer optimizer:** donor buffer of at least 14 days, earliest-expiry lots first, cold-chain and a 4 hour transit SLA,
  with a 0 to 100 score (urgency 40, wastage saved 30, logistics 20, donor safety 10) and a four-part explanation.
- **Crisis stress-test:** Outbreak Surge, Monsoon Delay and Blockade presets plus sliders; a 5-step guided tour.
- **Procurement, manifests, ROI reports, audit log, CSV export.**

## Layout

| Path | Purpose |
| --- | --- |
| `app/engine.py` | forecast, FEFO expiry, redistribution, procurement, explanation (pure functions) |
| `app/scenario.py` | seeded scenario generator |
| `app/main.py` | Flask app: `/`, `/healthz`, `GET /api/scenario?seed=`, `POST /api/plan` |
| `app/static/app.js`, `style.css`, `templates/index.html` | the interface |
| `tests/` | engine and web tests |

The browser runs the same formulas as `engine.py` so sliders respond instantly. Re-Roll fetches the scenario from the
server and falls back to a local generator if offline. `POST /api/plan` returns KPIs, ranked transfers with explanations and
procurement for any posted network.

## Setup

Requires Python 3.10+.

```bash
python -m venv venv  
venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m flask --app app.main run --debug                        # http://127.0.0.1:5000
python -m unittest discover -s tests -t . -v            # Windows: py -m ...
```

No keys or environment variables are needed. State is stored only in your browser (`localStorage`).

## Deploy (Cloud Run)

```bash
gcloud run deploy doseguard --source . --region <region> --allow-unauthenticated
```

## Limits

- Data is simulated; this is a decision-support prototype, not a clinical system.
- The CSP allows inline event attributes and styles (`script-src-attr`, `style-src 'unsafe-inline'`) because the interface
  uses them; a production build should move them into bound handlers.
- The interface is plain JavaScript with SVG charts, not React, TypeScript, Tailwind or Recharts.

## Strict TypeScript core (`src/`)

A typed, framework-free core that mirrors the Python engine and adds the evaluation hygiene items: types and runtime guards
(`src/types`), clinical constants, security helpers (HTML/control-character stripping, CSV formula neutralisation, validated
CSV and `localStorage` reads), the five engines (`src/engine`), a seeded scenario factory and a pure reducer
(`src/context/workspaceReducer.ts`). `tsconfig.json` enables every strict flag requested.

```bash
npm install
npm run typecheck     # tsc --noEmit, zero errors
npm test              # vitest: engines, reducer, security (14 tests)
```

A React 18 + TypeScript interface sits on top (`src/components`, `src/context`, `src/App.tsx`): error boundary with a reset,
a focus-trapped drawer (Escape closes, focus returns), a polite live toast region, mode switcher, re-roll, surge and delay
sliders, KPI row, forecast chart, AI recommendation feed, transfer drawer with score breakdown and explanation, FEFO ledger
procurement planner and the **Time Machine**: a counterfactual twin that scrubs 14 days ahead and compares "do nothing" with "follow the AI plan" (stockouts and expired units, side by side). `npm run dev` serves it, `npm run build` type-checks and bundles it into `dist/`.

The Time Machine also shows two day-synchronised facility maps (do nothing vs follow the plan) and a **Crisis Resilience Matrix**
that replays the network under four stress presets. The dashboard has the animated facility map with transfer arcs.

Also in the React version: **Workspace Studio** (brand copy plus safe CSV import/export; rows are validated, text cells are
formula-neutralised, files over 1 MB are refused), **Executive Reports** (impact KPIs, audit log, CSV export) and a 5-step
**60s Evaluator Tour** that switches views as it goes.

Also: a **Redistribution kanban** (Suggested, Dispatched, Completed) with printable **transfer manifests**, and a live
**transfer-quantity slider** in the proposal drawer that recomputes FEFO lots, score, before/after bars and the 14-day buffer badge.
The ledger has risk filters (Critical, Expiring, Surplus, Cold-Chain), search, facility pills, expandable lots with projected
waste and **Quick Transfer**. The KPI cards are buttons that open the matching filtered view. A **Predictions** view adds the
crisis presets, sliders and a per-facility forecast with a 7-day threshold line and stockout dates. A skip link, per-view page
titles and labelled tables/controls support keyboard and screen-reader use.
The React version now covers every view in the brief.

Differences from the brief: charts are plain SVG (not Recharts) and styles are one CSS file (not Tailwind). `window.print()` is
blocked in some embedded pages; use the browser's own print or Save as PDF there.
