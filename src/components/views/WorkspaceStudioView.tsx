import { useState, type ChangeEvent, type ReactElement } from 'react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { buildWorkspaceFromCsv, inventoryToCsv, SAMPLE_CSV } from '../../utils/csvWorkspace';
import { exportText } from '../../utils/download';
import { parseValidatedCsv } from '../../utils/security';
import { GlassCard } from '../ui/GlassCard';

type Tab = 'brand' | 'csv';
const MAX_BYTES = 1_000_000;

/** Custom-input builder: brand copy and safe CSV import/export. @returns studio card */
export function WorkspaceStudioView(): ReactElement {
  const { state, applyCustom } = useWorkspace();
  const [tab, setTab] = useState<Tab>('brand');
  const [brand, setBrand] = useState(state.brand);
  const [tagline, setTagline] = useState(state.tagline);
  const [csv, setCsv] = useState(() => inventoryToCsv(state));
  const [msgs, setMsgs] = useState<readonly string[]>([]);
  const apply = (): void => {
    const { validRows, rowErrors } = parseValidatedCsv(csv);
    if (validRows.length === 0) { setMsgs(['No valid rows found.', ...rowErrors.slice(0, 3)]); return; }
    setMsgs(rowErrors.slice(0, 5));
    applyCustom({ brand, tagline, ...buildWorkspaceFromCsv(validRows) });
  };
  const upload = (e: ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_BYTES) { setMsgs(['File is larger than 1 MB.']); return; }
    void file.text().then(setCsv);
  };
  return (<GlassCard title="Workspace Studio">
    <div role="tablist" aria-label="Studio sections">
      <button role="tab" aria-selected={tab === 'brand'} onClick={() => setTab('brand')}>1. Brand &amp; Hero</button>{' '}
      <button role="tab" aria-selected={tab === 'csv'} onClick={() => setTab('csv')}>2. Medicines, Batches &amp; CSV</button></div>
    {tab === 'brand' ? (<div role="tabpanel" style={{ marginTop: 12 }}>
      <label>Platform name <input value={brand} maxLength={40} onChange={(e) => setBrand(e.target.value)} /></label><br /><br />
      <label>Tagline <input value={tagline} maxLength={80} onChange={(e) => setTagline(e.target.value)} /></label></div>) : (
      <div role="tabpanel" style={{ marginTop: 12 }}>
        <p style={{ color: 'var(--mu)' }}>One row per batch: medicine, facility, batchId, quantity, daysUntilExpiry, dailyBurn. Up to 4 facilities.</p>
        <textarea aria-label="Inventory CSV" value={csv} onChange={(e) => setCsv(e.target.value)} rows={12} style={{ width: '100%' }} className="m" />
        <p><button onClick={() => exportText(SAMPLE_CSV, 'doseguard-template.csv')}>Download Sample CSV Template</button>{' '}
          <button onClick={() => exportText(inventoryToCsv(state), 'doseguard-inventory.csv')}>Export current stock</button>{' '}
          <input type="file" accept=".csv,text/csv" onChange={upload} aria-label="Upload CSV file" /></p></div>)}
    <p><button className="primary" onClick={apply}>Apply &amp; Launch Workspace</button></p>
    <ul role="status" aria-live="polite">{msgs.map((m) => <li key={m}>{m}</li>)}</ul>
  </GlassCard>);
}
