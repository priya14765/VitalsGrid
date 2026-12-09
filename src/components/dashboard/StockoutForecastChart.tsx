import { useMemo, type ReactElement } from 'react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { depletionTrajectory, effectiveBurn, runwayDays, totalStock } from '../../engine/forecastEngine';
import { GlassCard } from '../ui/GlassCard';

const DAYS = [0, 3, 7, 14] as const;

/** 14-day depletion curve for the most urgent row. @returns chart card */
export function StockoutForecastChart(): ReactElement {
  const { state } = useWorkspace();
  const worst = useMemo(() => {
    const scored = state.inventory.map((r) => {
      const burn = effectiveBurn(r.dailyBurn, state.params.demandSurgePercent);
      return { r, burn, stock: totalStock(r.batches), days: runwayDays(totalStock(r.batches), burn) };
    });
    return scored.reduce<(typeof scored)[number] | null>((a, b) => (a && a.days <= b.days ? a : b), null);
  }, [state]);
  if (!worst) return <GlassCard title="Predictive Stockout Forecast"><p>No inventory loaded.</p></GlassCard>;
  const pts = depletionTrajectory(worst.stock, worst.burn, DAYS);
  const max = Math.max(1, ...pts);
  const line = pts.map((v, i) => `${30 + (DAYS[i] ?? 0) * 25},${150 - (v / max) * 120}`).join(' ');
  const name = state.medicines.find((m) => m.id === worst.r.medicineId)?.name ?? worst.r.medicineId;
  return (<GlassCard title="Predictive Stockout Forecast">
    <svg viewBox="0 0 400 170" width="100%" role="img" aria-label={`${name} stock over 14 days: ${pts.join(', ')} units. Stockout risk in ${Math.floor(worst.days)} days.`}>
      <polyline points={line} fill="none" stroke="#EF4444" strokeWidth="3" />
      {DAYS.map((d) => (<text key={d} x={30 + d * 25} y={166} fill="#A3B1C9" fontSize="11" textAnchor="middle">{d === 0 ? 'Today' : `${d}d`}</text>))}</svg>
    <p className="m" style={{ color: 'var(--r)' }}>{name}: Stockout Risk in {Math.floor(worst.days)} Days</p></GlassCard>);
}
