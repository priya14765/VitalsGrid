import type { ReactElement } from 'react';
import { useWorkspace } from '../../context/WorkspaceContext';

/** Mode switcher, re-roll and the simulation controls. @returns header landmark */
export function CommandTopBar({ onTour }: { readonly onTour: () => void }): ReactElement {
  const { state, setMode, reroll, setParams } = useWorkspace();
  const { demandSurgePercent: surge, leadTimeDelayDays: delay } = state.params;
  return (<header className="bar" aria-label="Command bar">
    <div className="bar-context">
      <span className="eyebrow">Control tower</span>
      <strong>Network command center</strong>
    </div>
    <div role="group" aria-label="Workspace mode">
      <button aria-pressed={state.mode === 'AUTO_GENERATED'} onClick={() => setMode('AUTO_GENERATED')}>Auto-Generate</button>
      <button aria-pressed={state.mode === 'USER_CUSTOM'} onClick={() => setMode('USER_CUSTOM')}>Custom Input</button>
    </div>
    <button className="icon-button tour-button" onClick={onTour} aria-label="Start 60 second evaluator tour"><span aria-hidden="true">▶</span><span>60s tour</span></button>
    <button className="icon-button reroll-button" onClick={reroll} aria-label="Re-roll scenario"><span aria-hidden="true">↻</span><span>Re-Roll</span></button>
    <label className="range-control">Demand surge <span className="m">{surge}%</span>
      <input type="range" min={-20} max={150} value={surge} onChange={(e) => setParams(Number(e.target.value), delay)} aria-label="Demand surge percent" /></label>
    <label className="range-control">Supplier delay <span className="m">{delay}d</span>
      <input type="range" min={0} max={7} value={delay} onChange={(e) => setParams(surge, Number(e.target.value))} aria-label="Supplier delay days" /></label></header>);
}
