import { useMemo, type ReactElement } from 'react';
import { crisisMatrix } from '../../utils/crisisMatrix';
import type { AppState } from '../../types/domain';
import { GlassCard } from '../ui/GlassCard';

/** Runs all crisis presets at once. @param props workspace state @returns resilience matrix card */
export function CrisisMatrixCard({ state }: { readonly state: AppState }): ReactElement {
  const rows = useMemo(() => crisisMatrix(state), [state]);
  return (<div style={{ marginTop: 14 }} data-tour="crisis-matrix"><GlassCard title="Crisis Resilience Matrix (day 14)"><div style={{ overflowX: 'auto' }}><table>
    <caption className="sr-only">Stockouts on day 14 for each crisis scenario, with and without the AI plan</caption>
    <thead><tr><th scope="col">Scenario</th><th scope="col">Do nothing</th><th scope="col">With AI plan</th><th scope="col">Transfers</th><th scope="col">Orders arriving too late</th></tr></thead>
    <tbody>{rows.map((r) => (<tr key={r.label}><td>{r.label}</td><td className="m" style={{ color: 'var(--r)' }}>{r.doNothing}</td>
      <td className="m" style={{ color: 'var(--g)' }}>{r.withPlan}</td><td className="m">{r.transfers}</td><td className="m" style={{ color: r.lateOrders ? 'var(--a)' : 'var(--g)' }}>{r.lateOrders}</td></tr>))}</tbody></table></div>
    <p style={{ color: 'var(--mu)' }}>Each row replays the whole network under that stress. Supplier delays do not change transfers, but they make purchase orders arrive after the stockout.</p></GlassCard></div>);
}
