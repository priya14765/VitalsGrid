import { Fragment, useMemo, useState, type ReactElement } from 'react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { simulateFefo } from '../../engine/expiryEngine';
import { effectiveBurn, runwayDays, totalStock } from '../../engine/forecastEngine';
import { riskTier } from '../../engine/riskTier';
import type { InventoryFilter, InventoryRow, RiskTier, TransferProposal } from '../../types/domain';
import { GlassCard } from '../ui/GlassCard';

const FILTERS: readonly (readonly [InventoryFilter, string])[] = [['ALL', 'All'], ['CRITICAL', 'Critical Stockout'], ['EXPIRING', 'Expiring <30d'], ['SURPLUS', 'Surplus'], ['COLD', 'Cold-Chain']];
const COLOR: Readonly<Record<RiskTier, string>> = { CRITICAL: 'var(--r)', EXPIRING: 'var(--a)', SURPLUS: 'var(--g)', OPTIMAL: 'var(--c)' };
interface Props { readonly filter: InventoryFilter; readonly onFilter: (f: InventoryFilter) => void; readonly onQuickTransfer: (p: TransferProposal) => void }

function matches(f: InventoryFilter, tier: RiskTier, cold: boolean): boolean {
  if (f === 'ALL') return true;
  return f === 'COLD' ? cold : f === tier;
}

function LotDetail({ row, burn }: { readonly row: InventoryRow; readonly burn: number }): ReactElement {
  const waste = new Map(simulateFefo(row.batches, burn).map((w) => [w.batchId, w.unconsumed]));
  const days = runwayDays(totalStock(row.batches), burn);
  return (<div><p>Runway <progress max={60} value={Math.min(60, days)} aria-label="Runway against a 60 day scale" /> <span className="m">{days} d</span></p>
    <table><thead><tr><th scope="col">Lot</th><th scope="col">Units</th><th scope="col">Expires in</th><th scope="col">Projected waste</th></tr></thead>
      <tbody>{[...row.batches].sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry).map((b) => (<tr key={b.id}><td className="m">{b.id}</td><td className="m">{b.quantity}</td>
        <td className="m">{b.daysUntilExpiry} d</td><td className="m" style={{ color: (waste.get(b.id) ?? 0) > 0 ? 'var(--a)' : 'var(--mu)' }}>{waste.get(b.id) ?? 0}</td></tr>))}</tbody></table></div>);
}

/** Searchable, filterable FEFO ledger with expandable lots and quick transfer. @param props filter state and quick-transfer handler @returns ledger card */
export function InventoryLedgerView({ filter, onFilter, onQuickTransfer }: Props): ReactElement {
  const { state, proposals } = useWorkspace();
  const [q, setQ] = useState('');
  const [fac, setFac] = useState('');
  const [open, setOpen] = useState<Readonly<Record<string, boolean>>>({});
  const rows = useMemo(() => state.inventory.map((r) => {
    const med = state.medicines.find((m) => m.id === r.medicineId);
    const burn = effectiveBurn(r.dailyBurn, state.params.demandSurgePercent);
    return { r, burn, key: `${r.medicineId}-${r.facilityId}`, name: med?.name ?? r.medicineId, cold: med?.requiresColdChain ?? false,
      stock: totalStock(r.batches), days: runwayDays(totalStock(r.batches), burn), tier: riskTier(r, state.params) };
  }).filter((x) => (fac === '' || x.r.facilityId === fac) && x.name.toLowerCase().includes(q.toLowerCase()) && matches(filter, x.tier, x.cold))
    .sort((a, b) => a.days - b.days).slice(0, 80), [state, q, fac, filter]);
  return (<GlassCard title="Multi-Facility FEFO Batch Ledger">
    <div role="group" aria-label="Filters" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
      {FILTERS.map(([id, label]) => <button key={id} aria-pressed={filter === id} onClick={() => onFilter(id)}>{label}</button>)}
      <input type="search" placeholder="Search medicine" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search medicine" /></div>
    <div role="group" aria-label="Facility" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
      <button aria-pressed={fac === ''} onClick={() => setFac('')}>All facilities</button>
      {state.facilities.map((f) => <button key={f.id} aria-pressed={fac === f.id} onClick={() => setFac(f.id)}>{f.name}</button>)}</div>
    <div style={{ overflowX: 'auto' }}><table><caption className="sr-only">Stock by medicine and facility, most urgent first</caption>
      <thead><tr><th scope="col"><span className="sr-only">Expand</span></th><th scope="col">Medicine</th><th scope="col">Facility</th><th scope="col">Stock</th><th scope="col">Runway</th><th scope="col">Status</th></tr></thead>
      <tbody>{rows.length === 0 ? <tr><td colSpan={6}>No rows match these filters.</td></tr> : rows.map((x) => {
        const p = proposals.find((t) => t.medicineId === x.r.medicineId && t.recipientId === x.r.facilityId);
        return (<Fragment key={x.key}><tr><td><button aria-expanded={open[x.key] === true} aria-label={`Show lots for ${x.name}`} onClick={() => setOpen({ ...open, [x.key]: !open[x.key] })}>{open[x.key] ? '−' : '+'}</button></td>
          <td>{x.name}{x.cold ? ' ❄' : ''}</td><td>{state.facilities.find((f) => f.id === x.r.facilityId)?.name}</td><td className="m">{x.stock}</td><td className="m">{x.days}d</td>
          <td style={{ color: COLOR[x.tier], fontWeight: 600 }}>{x.tier}</td></tr>
          {open[x.key] ? (<tr><td colSpan={6}><LotDetail row={x.r} burn={x.burn} />{p ? <button className="primary" onClick={() => onQuickTransfer(p)}>Quick Transfer</button> : null}</td></tr>) : null}</Fragment>);
      })}</tbody></table></div></GlassCard>);
}
