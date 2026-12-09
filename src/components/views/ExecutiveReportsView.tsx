import type { ReactElement } from 'react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { csvCell } from '../../utils/csvWorkspace';
import { exportText } from '../../utils/download';
import { GlassCard } from '../ui/GlassCard';

/** ROI summary and audit log with formula-safe export. @returns reports card */
export function ExecutiveReportsView(): ReactElement {
  const { state } = useWorkspace();
  const saved = state.audit.reduce((s, a) => s + a.savingsUsd, 0);
  const rescued = state.transfers.reduce((s, t) => s + t.expiryUnitsSaved, 0);
  const csv = ['id,at,message,savingsUsd', ...state.audit.map((a) => [csvCell(a.id), csvCell(a.at), csvCell(a.message), a.savingsUsd].join(','))].join('\n');
  const kpis: readonly (readonly [string, string])[] = [['Transfers dispatched', String(state.transfers.length)], ['Units rescued from expiry', String(rescued)], ['Wastage prevented', `$${saved.toLocaleString()}`], ['Orders issued', String(state.orders.length)]];
  return (<GlassCard title="Executive Reports">
    <div className="grid4" role="list" aria-label="Impact metrics">{kpis.map(([l, v]) => (<div className="glass" role="listitem" key={l}><div className="m" style={{ fontSize: 26 }}>{v}</div><div style={{ color: 'var(--mu)' }}>{l}</div></div>))}</div>
    <h3>AI Audit Log</h3>
    {state.audit.length === 0 ? <p>No actions yet. Approve a transfer or purchase order to see it here.</p> : (<table><thead><tr><th scope="col">ID</th><th scope="col">Time</th><th scope="col">Action</th><th scope="col">Saved</th></tr></thead>
      <tbody>{state.audit.map((a) => (<tr key={a.id}><td className="m">{a.id}</td><td className="m">{a.at.slice(0, 19)}</td><td>{a.message}</td><td className="m">${a.savingsUsd}</td></tr>))}</tbody></table>)}
    <p><button className="primary" onClick={() => exportText(csv, 'doseguard-audit.csv')}>Export CSV Report</button></p></GlassCard>);
}
