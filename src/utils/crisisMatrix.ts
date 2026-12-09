import { workspaceReducer } from '../context/workspaceReducer';
import { timeline } from '../engine/counterfactualEngine';
import { effectiveBurn, runwayDays, totalStock } from '../engine/forecastEngine';
import { planProcurement } from '../engine/procurementEngine';
import { proposeTransfers } from '../engine/redistributionEngine';
import type { AppState, TransferProposal } from '../types/domain';

/** A named stress scenario. */
export interface CrisisPreset { readonly label: string; readonly surge: number; readonly delay: number }
/** Result of running one preset. */
export interface CrisisRow { readonly label: string; readonly doNothing: number; readonly withPlan: number; readonly transfers: number; readonly lateOrders: number }
/** The built-in crisis presets. */
export const CRISIS_PRESETS: readonly CrisisPreset[] = [
  { label: 'Normal Baseline', surge: 0, delay: 0 }, { label: 'Outbreak Surge (+90%)', surge: 90, delay: 0 },
  { label: 'Monsoon Highway Delay (+48h)', surge: 0, delay: 2 }, { label: 'Outbreak + Monsoon', surge: 90, delay: 2 },
];

/** Applies every proposal in order. @param state start state @param proposals transfers @returns state after all transfers */
export function applyPlan(state: AppState, proposals: readonly TransferProposal[]): AppState {
  return proposals.reduce((s, p) => workspaceReducer(s, { type: 'EXECUTE_TRANSFER', proposal: p, at: 'preview' }), state);
}

function lateOrders(s: AppState): number {
  return planProcurement(s).filter((o) => {
    const rows = s.inventory.filter((r) => r.medicineId === o.medicineId);
    const cover = Math.min(...rows.map((r) => runwayDays(totalStock(r.batches), effectiveBurn(r.dailyBurn, s.params.demandSurgePercent))));
    return o.leadDays > cover;
  }).length;
}

/** Runs every preset against the workspace. @param state workspace @returns stockouts on day 14 with and without the plan, plus late orders */
export function crisisMatrix(state: AppState): readonly CrisisRow[] {
  return CRISIS_PRESETS.map((p) => {
    const s: AppState = { ...state, params: { demandSurgePercent: p.surge, leadTimeDelayDays: p.delay } };
    const props = proposeTransfers(s);
    const end = (x: AppState): number => timeline(x)[14]?.stockoutRows ?? 0;
    return { label: p.label, doNothing: end(s), withPlan: end(applyPlan(s, props)), transfers: props.length, lateOrders: lateOrders(s) };
  });
}
