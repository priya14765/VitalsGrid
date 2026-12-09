import { useState, type ReactElement, type ReactNode } from 'react';
import { useWorkspace } from '../../context/WorkspaceContext';
import type { TransferProposal } from '../../types/domain';
import { TransferManifestModal } from '../modals/TransferManifestModal';

function Column({ title, color, count, children }: { readonly title: string; readonly color: string; readonly count: number; readonly children: ReactNode }): ReactElement {
  return (<section className="glass" aria-label={title}><h2 style={{ color }}>{title} <span className="m">({count})</span></h2>{children}</section>);
}

/** Three-stage transfer pipeline with printable manifests. @param props handler that opens a plan @returns board */
export function RedistributionKanbanView({ onViewPlan }: { readonly onViewPlan: (p: TransferProposal) => void }): ReactElement {
  const { state, proposals, completeTransfer } = useWorkspace();
  const [manifest, setManifest] = useState<TransferProposal | null>(null);
  const med = (id: string): string => state.medicines.find((m) => m.id === id)?.name ?? id;
  const fac = (id: string): string => state.facilities.find((f) => f.id === id)?.name ?? id;
  const transit = state.transfers.filter((t) => t.status === 'IN_TRANSIT');
  const done = state.transfers.filter((t) => t.status === 'COMPLETED');
  const card = (t: TransferProposal, actions: ReactNode): ReactElement => (
    <article key={t.id} className="glass" style={{ marginBottom: 10 }}><strong>{t.quantity} × {med(t.medicineId)}</strong>
      <div style={{ color: 'var(--mu)' }}>{fac(t.donorId)} → {fac(t.recipientId)}</div><div className="m">Match {t.score}/100 · {t.transitHours} h</div>{actions}</article>);
  const manifestBtn = (t: TransferProposal): ReactElement => <button onClick={() => setManifest(t)}>Manifest</button>;
  return (<><div className="grid4" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
    <Column title="Suggested by AI" color="var(--c)" count={proposals.length}>{proposals.length === 0 ? <p>No open deficits.</p> : proposals.map((t) => card(t, <button className="primary" onClick={() => onViewPlan(t)}>View Plan</button>))}</Column>
    <Column title="Approved & Dispatched" color="var(--a)" count={transit.length}>{transit.map((t) => card(t, <>{manifestBtn(t)} <button onClick={() => completeTransfer(t.id)}>Mark delivered</button></>))}</Column>
    <Column title="Completed" color="var(--g)" count={done.length}>{done.map((t) => card(t, manifestBtn(t)))}</Column></div>
    <TransferManifestModal transfer={manifest} onClose={() => setManifest(null)} /></>);
}
