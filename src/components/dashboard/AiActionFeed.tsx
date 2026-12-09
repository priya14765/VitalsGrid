import type { CSSProperties, ReactElement } from 'react';
import { useWorkspace } from '../../context/WorkspaceContext';
import type { TransferProposal } from '../../types/domain';
import { GlassCard } from '../ui/GlassCard';

/** Prioritised recommendation cards. @param props handler for opening a transfer plan @returns feed card */
export function AiActionFeed({ onOpen }: { readonly onOpen: (p: TransferProposal) => void }): ReactElement {
  const { state, proposals, suggestedOrders } = useWorkspace();
  const top = proposals[0];
  const order = suggestedOrders[0];
  const med = (id: string): string => state.medicines.find((m) => m.id === id)?.name ?? id;
  return (<GlassCard title="AI Recommendations">
    <div className="recommendation-head"><span className="ai-status"><i />Live analysis</span><span className="m">{proposals.length} actions</span></div>
    {top ? (<div className="recommendation-primary" data-tour="ai-recommendation">
      <div className="risk-token"><span>01</span><small>URGENT</small></div>
      <div className="recommendation-copy">
        <span className="recommendation-label">Prevent stockout</span>
        <strong>{med(top.medicineId)}</strong>
        <p>At <b>{top.recipientId}</b> · Transfer <b>{top.quantity} units</b> from <b>{top.donorId}</b></p>
      </div>
      <button className="plan-button" onClick={() => onOpen(top)}>View plan <span>→</span></button>
      <div className="match-ring" style={{ '--score': `${top.score * 3.6}deg` } as CSSProperties}><b>{top.score}%</b><small>match</small></div>
    </div>) : <p>No open stockout risks.</p>}
    {order ? <div className="procurement-note"><span>PROCURE</span><p>Order <b>{order.quantity} units</b> of {med(order.medicineId)}<small>{order.leadDays}-day lead time</small></p></div> : null}
  </GlassCard>);
}
