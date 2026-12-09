import type { ReactElement } from 'react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { GlassCard } from '../ui/GlassCard';

/** Suggested purchase orders with approval. @returns planner card */
export function ProcurementPlannerView(): ReactElement {
  const { state, suggestedOrders, approveOrder } = useWorkspace();
  const med = (id: string): string => state.medicines.find((m) => m.id === id)?.name ?? id;
  return (<GlassCard title="Intelligent Procurement Planner">
    {suggestedOrders.length === 0 ? <p>No orders needed for the current forecast.</p> : (<table><thead><tr><th scope="col">Medicine</th><th scope="col">Quantity</th><th scope="col">Lead time</th><th scope="col">Action</th></tr></thead>
      <tbody>{suggestedOrders.slice(0, 12).map((o) => (<tr key={o.id}><td>{med(o.medicineId)}</td><td className="m">{o.quantity}</td><td className="m">{o.leadDays}d</td>
        <td><button className="primary" onClick={() => approveOrder(o)} aria-label={`Approve and issue purchase order for ${med(o.medicineId)}`}>Approve &amp; Issue PO</button></td></tr>))}</tbody></table>)}
    <h3>Ordered</h3><p className="m">{state.orders.map((o) => `${o.id}: ${o.quantity}`).join(' · ') || 'None yet'}</p></GlassCard>);
}
