import { useState, type ReactElement } from 'react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { riskTier } from '../../engine/riskTier';
import { effectiveBurn, runwayDays, totalStock } from '../../engine/forecastEngine';
import { CRISIS_PRESETS } from '../../utils/crisisMatrix';
import { MultiFacilityForecast } from '../dashboard/MultiFacilityForecast';
import { GlassCard } from '../ui/GlassCard';

/** Crisis presets, sliders and a per-facility forecast for one medicine. @returns simulator card */
export function DigitalTwinSimulatorView(): ReactElement {
  const { state, setParams } = useWorkspace();
  const [med, setMed] = useState(state.medicines[0]?.id ?? '');
  const { demandSurgePercent: surge, leadTimeDelayDays: delay } = state.params;
  const rows = state.inventory.filter((r) => r.medicineId === med);
  return (<GlassCard title="Digital Twin Crisis Simulator">
    <div role="group" aria-label="Crisis presets" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
      {CRISIS_PRESETS.map((p) => (<button key={p.label} aria-pressed={surge === p.surge && delay === p.delay} onClick={() => setParams(p.surge, p.delay)}>{p.label}</button>))}</div>
    <label>Demand surge <b className="m">{surge}%</b> <input type="range" min={-20} max={150} value={surge} onChange={(e) => setParams(Number(e.target.value), delay)} aria-label="Demand surge percent" /></label>{' '}
    <label>Supplier delay <b className="m">{delay}d</b> <input type="range" min={0} max={7} value={delay} onChange={(e) => setParams(surge, Number(e.target.value))} aria-label="Supplier delay days" /></label>
    <p><label>Medicine <select value={med} onChange={(e) => setMed(e.target.value)}>{state.medicines.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label></p>
    <MultiFacilityForecast state={state} medicineId={med} />
    <table><caption className="sr-only">Stockout dates by facility</caption><thead><tr><th scope="col">Facility</th><th scope="col">Stock</th><th scope="col">Runway</th><th scope="col">Stockout date</th><th scope="col">Status</th></tr></thead>
      <tbody>{rows.map((r) => {
        const days = runwayDays(totalStock(r.batches), effectiveBurn(r.dailyBurn, surge));
        return (<tr key={r.facilityId}><td>{state.facilities.find((f) => f.id === r.facilityId)?.name}</td><td className="m">{totalStock(r.batches)}</td><td className="m">{days}d</td>
          <td className="m">{days >= 999 ? 'n/a' : new Date(Date.now() + days * 864e5).toLocaleDateString('en-GB')}</td><td>{riskTier(r, state.params)}</td></tr>);
      })}</tbody></table></GlassCard>);
}
