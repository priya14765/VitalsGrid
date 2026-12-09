import type { ReactElement } from 'react';
import { depletionTrajectory, effectiveBurn, runwayDays, totalStock } from '../../engine/forecastEngine';
import type { AppState } from '../../types/domain';

const DAYS = [0, 3, 7, 14] as const;
const COLORS = ['#EF4444', '#10B981', '#8B5CF6', '#38BDF8'] as const;

/** One line per facility for a medicine, with the 7-day safety threshold. @param props state and medicine id @returns chart */
export function MultiFacilityForecast({ state, medicineId }: { readonly state: AppState; readonly medicineId: string }): ReactElement {
  const rows = state.inventory.filter((r) => r.medicineId === medicineId).map((r) => {
    const burn = effectiveBurn(r.dailyBurn, state.params.demandSurgePercent);
    return { r, burn, stock: totalStock(r.batches), days: runwayDays(totalStock(r.batches), burn) };
  });
  const max = Math.max(1, ...rows.map((x) => x.stock));
  const y = (v: number): number => 150 - (v / max) * 120;
  const worst = rows.reduce<(typeof rows)[number] | null>((a, b) => (a && a.days <= b.days ? a : b), null);
  const label = worst ? `Stockout Risk in ${Math.floor(worst.days)} Days` : 'No data';
  return (<div><svg viewBox="0 0 400 175" width="100%" role="img" aria-label={`Forecast for ${medicineId} by facility. ${label}.`}>
    {worst ? <line x1="30" x2="380" y1={y(worst.burn * 7)} y2={y(worst.burn * 7)} stroke="#EF4444" strokeDasharray="4 4" /> : null}
    {rows.map((x, i) => (<polyline key={x.r.facilityId} fill="none" strokeWidth="2.5" stroke={COLORS[i % COLORS.length]}
      points={depletionTrajectory(x.stock, x.burn, DAYS).map((v, k) => `${30 + (DAYS[k] ?? 0) * 25},${y(v)}`).join(' ')} />))}
    {DAYS.map((d) => <text key={d} x={30 + d * 25} y={170} fill="#A3B1C9" fontSize="11" textAnchor="middle">{d === 0 ? 'Today' : `${d}d`}</text>)}</svg>
    <p className="m" style={{ color: 'var(--r)' }}>{label} (dashed line: 7-day safety threshold)</p>
    <p>{rows.map((x, i) => (<span key={x.r.facilityId} style={{ color: COLORS[i % COLORS.length], marginRight: 12 }}>● {state.facilities.find((f) => f.id === x.r.facilityId)?.name}</span>))}</p></div>);
}
