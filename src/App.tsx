import { useEffect, useState, type ReactElement } from 'react';
import { WorkspaceProvider, useWorkspace } from './context/WorkspaceContext';
import { AiActionFeed } from './components/dashboard/AiActionFeed';
import { NetworkMap } from './components/dashboard/NetworkMap';
import { KpiTelemetryRow } from './components/dashboard/KpiTelemetryRow';
import { StockoutForecastChart } from './components/dashboard/StockoutForecastChart';
import { CommandTopBar } from './components/layout/CommandTopBar';
import { HeroCommandBanner } from './components/layout/HeroCommandBanner';
import { SidebarNav, type ViewId } from './components/layout/SidebarNav';
import { TransferProposalDrawer } from './components/modals/TransferProposalDrawer';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { LiveToastRegion } from './components/ui/LiveToastRegion';
import { DigitalTwinSimulatorView } from './components/views/DigitalTwinSimulatorView';
import { InventoryLedgerView } from './components/views/InventoryLedgerView';
import { ProcurementPlannerView } from './components/views/ProcurementPlannerView';
import { GuidedTourOverlay } from './components/modals/GuidedTourOverlay';
import { RedistributionKanbanView } from './components/views/RedistributionKanbanView';
import { ExecutiveReportsView } from './components/views/ExecutiveReportsView';
import { WorkspaceStudioView } from './components/views/WorkspaceStudioView';
import { TimeMachineView } from './components/views/TimeMachineView';
import type { InventoryFilter, TransferProposal } from './types/domain';

function Shell(): ReactElement {
  const { state, proposals } = useWorkspace();
  const [view, setView] = useState<ViewId>('dashboard');
  const [filter, setFilter] = useState<InventoryFilter>('ALL');
  useEffect(() => { document.title = `${view} · DoseGuard`; }, [view]);
  const goTo = (v: ViewId, f: InventoryFilter): void => { setFilter(f); setView(v); };
  const [tour, setTour] = useState(false);
  const [open, setOpen] = useState<TransferProposal | null>(null);
  return (<div className="shell"><a className="skip" href="#main">Skip to main content</a><SidebarNav active={view} onSelect={setView} brand={state.brand} tagline={state.tagline} />
    <main id="main" data-view={view}><CommandTopBar onTour={() => setTour(true)} />
      {view === 'dashboard' ? (<><HeroCommandBanner /><KpiTelemetryRow onSelect={goTo} /><div className="grid2"><StockoutForecastChart /><AiActionFeed onOpen={setOpen} /></div>
        <div style={{ marginTop: 14 }}><NetworkMap title="Facility Inventory Overview" state={state} arcs={proposals} day={0} /></div></>) : null}
      {view === 'inventory' ? <InventoryLedgerView filter={filter} onFilter={setFilter} onQuickTransfer={setOpen} /> : null}
      {view === 'predictions' ? <DigitalTwinSimulatorView /> : null}
      {view === 'timemachine' ? <TimeMachineView /> : null}
      {view === 'redistribution' ? <RedistributionKanbanView onViewPlan={setOpen} /> : null}
      {view === 'procurement' ? <ProcurementPlannerView /> : null}
      {view === 'reports' ? <ExecutiveReportsView /> : null}
      {view === 'studio' ? <WorkspaceStudioView /> : null}
    </main><TransferProposalDrawer proposal={open} onClose={() => setOpen(null)} />{tour ? <GuidedTourOverlay onNavigate={setView} onClose={() => setTour(false)} /> : null}<LiveToastRegion message={state.toast} /></div>);
}

/** Application root with error recovery. @returns the app */
export function App(): ReactElement {
  return (<ErrorBoundary><WorkspaceProvider><Shell /></WorkspaceProvider></ErrorBoundary>);
}
