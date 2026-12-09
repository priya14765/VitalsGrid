import type { ReactElement } from 'react';

/** Views available in the app. */
export type ViewId = 'dashboard' | 'inventory' | 'predictions' | 'timemachine' | 'redistribution' | 'procurement' | 'reports' | 'studio';
const ITEMS: readonly (readonly [ViewId, string])[] = [['dashboard', 'Dashboard'], ['inventory', 'Inventory'], ['predictions', 'Predictions'], ['timemachine', 'Time Machine'], ['redistribution', 'Redistribution'], ['procurement', 'Procurement'], ['reports', 'Reports'], ['studio', 'Workspace Studio']];
interface Props { readonly active: ViewId; readonly onSelect: (v: ViewId) => void; readonly brand: string; readonly tagline: string }

/** Left navigation rail. @param props active view, selection handler, brand text @returns aside landmark */
export function SidebarNav({ active, onSelect, brand, tagline }: Props): ReactElement {
  return (<aside aria-label="Primary">
    <div className="brand-lockup">
      <div className="brand-mark" aria-hidden="true"><span /></div>
      <div><strong>{brand}</strong><div className="brand-tagline">{tagline}</div></div>
    </div>
    <nav aria-label="Main views">{ITEMS.map(([id, label]) => (
      <button key={id} aria-label={label} title={label} aria-current={active === id ? 'page' : undefined} onClick={() => onSelect(id)}>
        <span className={`nav-icon nav-${id}`} aria-hidden="true" />
        <span>{label}</span>
      </button>))}</nav>
    <div className="sidebar-status">
      <div><span className="status-dot" />System operational</div>
      <small>Network sync · live</small>
    </div>
  </aside>);
}
