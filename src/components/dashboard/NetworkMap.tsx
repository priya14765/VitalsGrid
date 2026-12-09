import type { ReactElement } from 'react';
import { effectiveBurn } from '../../engine/forecastEngine';
import { totalStock } from '../../engine/forecastEngine';
import type { AppState, Facility, TransferProposal } from '../../types/domain';
import { GlassCard } from '../ui/GlassCard';

interface Props { readonly title: string; readonly state: AppState; readonly arcs: readonly TransferProposal[]; readonly day: number }

function outCount(state: AppState, f: Facility, day: number): number {
  return state.inventory.filter((r) => r.facilityId === f.id
    && totalStock(r.batches) - effectiveBurn(r.dailyBurn, state.params.demandSurgePercent) * day <= 0).length;
}

/** Regional map: nodes turn red when lines run out on the chosen day; dashed arcs show planned transfers. @param props title, state, arcs, day @returns map card */
export function NetworkMap({ title, state, arcs, day }: Props): ReactElement {
  const at = (id: string): Facility | undefined => state.facilities.find((f) => f.id === id);
  const nodes = state.facilities.map((f) => ({ f, out: outCount(state, f, day) }));
  const summary = nodes.map((n) => `${n.f.name}: ${n.out > 0 ? `${n.out} lines out of stock` : 'stable'}`).join('; ');
  return (<GlassCard title={title}>
    <svg viewBox="0 0 600 290" width="100%" role="img" aria-label={`Facility network on day ${day}. ${summary}`}>
      {arcs.map((p) => {
        const a = at(p.donorId);
        const b = at(p.recipientId);
        if (!a || !b) return null;
        return <path key={p.id} className="arc" d={`M${a.x} ${a.y} Q${(a.x + b.x) / 2} ${Math.min(a.y, b.y) - 55} ${b.x} ${b.y}`} fill="none" stroke="#10B981" strokeWidth="2" />;
      })}
      {nodes.map(({ f, out }) => (<g key={f.id}>
        {out > 0 ? <circle className="pulse" cx={f.x} cy={f.y} r="14" fill="#EF4444" /> : null}
        <circle cx={f.x} cy={f.y} r="13" fill={out > 0 ? '#EF4444' : '#10B981'} stroke="#06101c" strokeWidth="3" />
        <text x={f.x} y={f.y + 34} textAnchor="middle" fill={out > 0 ? '#FCA5A5' : '#6EE7B7'} fontSize="12" fontWeight="600">{out > 0 ? `At Risk (${out} lines)` : 'Stable'}</text>
        <text x={f.x} y={f.y + 48} textAnchor="middle" fill="#A3B1C9" fontSize="11">{f.name}</text></g>))}
    </svg></GlassCard>);
}
