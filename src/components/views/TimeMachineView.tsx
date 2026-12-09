import { useMemo, useState, type ReactElement } from 'react';
import { applyPlan } from '../../utils/crisisMatrix';
import { NetworkMap } from '../dashboard/NetworkMap';
import { CrisisMatrixCard } from './CrisisMatrixCard';
import { useWorkspace } from '../../context/WorkspaceContext';
import { planBenefit, timeline, type DayMetrics } from '../../engine/counterfactualEngine';
import { GlassCard } from '../ui/GlassCard';

const X = (d: number): number => 20 + d * 25;

function Line({ data, max, color }: { readonly data: readonly DayMetrics[]; readonly max: number; readonly color: string }): ReactElement {
  const pts = data.map((m) => `${X(m.day)},${110 - (m.stockoutRows / max) * 100}`).join(' ');
  return <polyline points={pts} fill="none" stroke={color} strokeWidth="3" />;
}

function Panel({ title, m, color }: { readonly title: string; readonly m: DayMetrics; readonly color: string }): ReactElement {
  return (<div className="glass" role="group" aria-label={title}><h3 style={{ color }}>{title}</h3>
    <div className="m" style={{ fontSize: 34, color }}>{m.stockoutRows}</div><div>medicine lines out of stock</div>
    <div className="m" style={{ fontSize: 24 }}>{m.expiredUnits}</div><div>units expired unused</div></div>);
}

/** Counterfactual twin: do nothing versus follow the AI plan, scrubbed day by day. @returns view card */
export function TimeMachineView(): ReactElement {
  const { state, proposals } = useWorkspace();
  const [day, setDay] = useState(7);
  const base = useMemo(() => timeline(state), [state]);
  const planState = useMemo(() => applyPlan(state, proposals), [state, proposals]);
  const plan = useMemo(() => timeline(planState), [planState]);
  const b = base[day];
  const p = plan[day];
  const max = Math.max(1, ...base.map((m) => m.stockoutRows), ...plan.map((m) => m.stockoutRows));
  if (!b || !p) return <GlassCard title="Time Machine"><p>No projection available.</p></GlassCard>;
  const gain = planBenefit(b, p);
  return (<><GlassCard title="Time Machine: what if you act, or don't?">
    <div data-tour="time-machine-scrubber"><label>Day <span className="m">{day}</span> <input type="range" min={0} max={14} value={day} onChange={(e) => setDay(Number(e.target.value))} aria-label="Day to inspect" /></label></div>
    <div className="grid2" style={{ margin: '12px 0' }}><Panel title="If you do nothing" m={b} color="var(--r)" /><Panel title="If you follow the AI plan" m={p} color="var(--g)" /></div>
    <div className="grid2" data-tour="time-machine-maps" style={{ gridTemplateColumns: '1fr 1fr', margin: '12px 0' }}>
      <NetworkMap title="Network if you do nothing" state={state} arcs={[]} day={day} />
      <NetworkMap title="Network if you follow the plan" state={planState} arcs={proposals} day={day} /></div>
    <svg viewBox="0 0 380 125" width="100%" role="img" aria-label="Medicine lines out of stock over 14 days, doing nothing versus following the plan">
      <Line data={base} max={max} color="#EF4444" /><Line data={plan} max={max} color="#10B981" />
      <line x1={X(day)} x2={X(day)} y1="5" y2="112" stroke="#38BDF8" strokeDasharray="4 4" /></svg>
    <p>By day {day}, following the plan prevents <b className="m">{gain.stockoutsPrevented}</b> stockouts and saves <b className="m">{gain.unitsSaved}</b> units from expiring.</p>
  </GlassCard><CrisisMatrixCard state={state} /></>);
}
