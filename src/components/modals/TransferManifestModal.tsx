import type { ReactElement } from 'react';
import { useWorkspace } from '../../context/WorkspaceContext';
import type { TransferProposal } from '../../types/domain';
import { AccessibleDrawer } from '../ui/AccessibleDrawer';

interface Props { readonly transfer: TransferProposal | null; readonly onClose: () => void }

/** Printable clinical transfer manifest. @param props transfer and close handler @returns dialog */
export function TransferManifestModal({ transfer: t, onClose }: Props): ReactElement {
  const { state } = useWorkspace();
  const med = t ? state.medicines.find((m) => m.id === t.medicineId) : undefined;
  const fac = (id: string | undefined): string => state.facilities.find((f) => f.id === id)?.name ?? '';
  return (<AccessibleDrawer open={t !== null} title="Transfer manifest" onClose={onClose}>
    <h2>Clinical Transfer Manifest</h2>
    {t ? (<><p className="m">{t.id}</p>
      <table><tbody>
        <tr><th scope="row">Item</th><td>{t.quantity} × {med?.name ?? t.medicineId}</td></tr>
        <tr><th scope="row">Route</th><td>{fac(t.donorId)} → {fac(t.recipientId)}</td></tr>
        <tr><th scope="row">Transit</th><td className="m">{t.transitHours} h</td></tr>
        <tr><th scope="row">Temperature</th><td>{med?.requiresColdChain ? '2–8 °C cold chain' : '15–25 °C ambient'}</td></tr>
        <tr><th scope="row">Match score</th><td className="m">{t.score}/100</td></tr></tbody></table>
      <h3>Batch lots (earliest expiry first)</h3>
      <table><thead><tr><th scope="col">Lot</th><th scope="col">Units</th><th scope="col">Expires in</th></tr></thead>
        <tbody>{t.lots.map((l) => (<tr key={l.batchId}><td className="m">{l.batchId}</td><td className="m">{l.quantity}</td><td className="m">{l.daysUntilExpiry} d</td></tr>))}</tbody></table>
      <p style={{ border: '2px solid var(--g)', color: 'var(--g)', borderRadius: 10, padding: '8px 12px', textAlign: 'center', fontWeight: 800 }}>DIGITALLY AUTHORIZED · {t.id}</p>
      <button className="primary" onClick={() => window.print()}>Print manifest</button>{' '}<button onClick={onClose}>Close</button></>) : null}
  </AccessibleDrawer>);
}
