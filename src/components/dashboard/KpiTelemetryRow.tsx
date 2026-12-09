import { useMemo, type ReactElement } from 'react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { riskTier } from '../../engine/riskTier';
import type { InventoryFilter } from '../../types/domain';
import type { ViewId } from '../layout/SidebarNav';

/** Four clickable headline counters that jump to the matching view. @param props navigation handler @returns KPI region */
export function KpiTelemetryRow({ onSelect }: { readonly onSelect: (view: ViewId, filter: InventoryFilter) => void }): ReactElement {
  const { state, proposals } = useWorkspace();
  const k = useMemo(() => {
    const tiers = state.inventory.map((r) => riskTier(r, state.params));
    return [['Total Medicines Tracked', state.medicines.length, 'var(--c)', 'inventory', 'ALL'], ['At Risk of Stockout (≤7d)', tiers.filter((t) => t === 'CRITICAL').length, 'var(--r)', 'inventory', 'CRITICAL'],
      ['Expiring Soon (≤30d)', tiers.filter((t) => t === 'EXPIRING').length, 'var(--a)', 'inventory', 'EXPIRING'], ['Suggested Transfers', proposals.length, 'var(--g)', 'redistribution', 'ALL']] as const;
  }, [state, proposals]);
  return (<div className="grid4" role="region" aria-label="Key metrics" data-tour="dashboard-kpis">{k.map(([label, value, color, view, filter]) => (
    <button className="glass kpi" key={label} onClick={() => onSelect(view, filter)} aria-label={`${label}: ${value}. Open details`}>
      <div className="m" style={{ fontSize: 32, color }}>{value}</div><div style={{ color: 'var(--mu)' }}>{label}</div></button>))}</div>);
}
