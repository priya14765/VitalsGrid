import { useEffect, useState, type ReactElement } from 'react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { deductFefo } from '../../context/workspaceReducer';
import { totalWastage } from '../../engine/expiryEngine';
import { effectiveBurn, runwayDays, totalStock } from '../../engine/forecastEngine';
import { donorRunwayAfter, donorStock, withQuantity } from '../../engine/redistributionEngine';
import { narrateTransfer } from '../../engine/xaiNarrator';
import type { TransferProposal } from '../../types/domain';
import { AccessibleDrawer } from '../ui/AccessibleDrawer';

interface Props { readonly proposal: TransferProposal | null; readonly onClose: () => void }
type Named = readonly { readonly id: string; readonly name: string }[];
const nameOf = (list: Named, id: string): string => list.find((x) => x.id === id)?.name ?? id;

/** Transfer plan with live quantity slider, before/after bars, score breakdown and approval. @param props proposal and close handler @returns drawer */
export function TransferProposalDrawer({ proposal, onClose }: Props): ReactElement {
  const { state, executeTransfer } = useWorkspace();
  const [qty, setQty] = useState(0);
  useEffect(() => { setQty(proposal?.quantity ?? 0); }, [proposal]);
  const p = proposal ? withQuantity(state, proposal, qty || proposal.quantity) : null;
  const rec = p ? state.inventory.find((r) => r.medicineId === p.medicineId && r.facilityId === p.recipientId) : undefined;
  const don = p ? state.inventory.find((r) => r.medicineId === p.medicineId && r.facilityId === p.donorId) : undefined;
  const burn = (b: number): number => effectiveBurn(b, state.params.demandSurgePercent);
  const before = rec ? runwayDays(totalStock(rec.batches), burn(rec.dailyBurn)) : 0;
  const after = rec && p ? runwayDays(totalStock(rec.batches) + p.quantity, burn(rec.dailyBurn)) : 0;
  const wasteBefore = don ? totalWastage(don.batches, burn(don.dailyBurn)) : 0;
  const wasteAfter = don && p ? totalWastage(deductFefo(don.batches, p.quantity), burn(don.dailyBurn)) : 0;
  const bufferOk = p ? donorRunwayAfter(state, p) >= 14 : true;
  const names = p ? { medicine: nameOf(state.medicines, p.medicineId), donor: nameOf(state.facilities, p.donorId), recipient: nameOf(state.facilities, p.recipientId) } : null;
  const approve = (): void => { if (p) executeTransfer(p); onClose(); };
  return (<AccessibleDrawer open={proposal !== null} title="Transfer proposal" onClose={onClose}>
    <h2>Transfer Proposal</h2>
    {p && names ? (<><p className="m">{names.donor} → {names.recipient} · {p.quantity} units · {p.transitHours} h</p>
      <label>Quantity <b className="m">{p.quantity}</b> <input type="range" min={Math.min(10, donorStock(state, p) - 1)} max={Math.max(11, Math.min(80, donorStock(state, p) - 1))} value={p.quantity} onChange={(e) => setQty(Number(e.target.value))} aria-label="Transfer quantity" /></label>
      <p role="status" style={{ color: bufferOk ? 'var(--g)' : 'var(--r)' }}>{bufferOk ? '✅ 14-Day Buffer Intact' : '⚠️ Buffer Breach Warning'}</p>
      <h3>Recipient runway</h3><p className="m">{before} d → {after} d <progress max={60} value={Math.min(60, after)} aria-label="Recipient runway after transfer" /></p>
      <h3>Donor expiry waste</h3><p className="m">{wasteBefore} units → {wasteAfter} units</p>
      <h3>AI Match Score <span className="m">{p.score}/100</span></h3>
      <ul className="m"><li>Urgency {p.scoreParts.urgency}/40</li><li>Wastage saved {p.scoreParts.wastage}/30</li><li>Logistics {p.scoreParts.logistics}/20</li><li>Buffer safety {p.scoreParts.buffer}/10</li></ul>
      <h3>Why this decision?</h3><ul>{narrateTransfer(p, names, before).map((l) => <li key={l}>{l}</li>)}</ul>
      <button className="primary" onClick={approve}>Approve &amp; Dispatch Transfer</button> <button onClick={onClose}>Cancel</button></>) : null}
  </AccessibleDrawer>);
}
