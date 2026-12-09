import type { AppState, Batch, InventoryRow, ProcurementOrder, SimulationParams, TransferProposal, WorkspaceMode } from '../types/domain';
import { clampFiniteNumber, sanitizeDisplayText } from '../utils/security';
import { createProceduralScenario } from '../utils/scenarioFactory';

/** User-built workspace payload. */
export interface CustomWorkspace { readonly brand: string; readonly tagline: string; readonly facilities: AppState['facilities']; readonly medicines: AppState['medicines']; readonly inventory: AppState['inventory'] }
/** All state transitions. */
export type WorkspaceAction =
  | { readonly type: 'SET_MODE'; readonly mode: WorkspaceMode }
  | { readonly type: 'REROLL_SCENARIO' }
  | { readonly type: 'APPLY_CUSTOM_WORKSPACE'; readonly workspace: CustomWorkspace }
  | { readonly type: 'EXECUTE_TRANSFER'; readonly proposal: TransferProposal; readonly at: string }
  | { readonly type: 'COMPLETE_TRANSFER'; readonly id: string; readonly at: string }
  | { readonly type: 'APPROVE_PROCUREMENT_ORDER'; readonly order: ProcurementOrder; readonly at: string }
  | { readonly type: 'UPDATE_SIMULATION_PARAMS'; readonly params: SimulationParams };

/** Deducts units earliest-expiry first. @param batches lots @param quantity units @returns remaining non-empty lots */
export function deductFefo(batches: readonly Batch[], quantity: number): readonly Batch[] {
  let left = quantity;
  return [...batches].sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry).map((b) => {
    const take = Math.min(left, b.quantity);
    left -= take;
    return { ...b, quantity: b.quantity - take };
  }).filter((b) => b.quantity > 0);
}

function applyTransfer(state: AppState, p: TransferProposal, at: string): AppState {
  const inventory = state.inventory.map((r): InventoryRow => {
    if (r.medicineId !== p.medicineId) return r;
    if (r.facilityId === p.donorId) return { ...r, batches: deductFefo(r.batches, p.quantity) };
    const moved = p.lots.map((l): Batch => ({ id: `${l.batchId}-T`, quantity: l.quantity, daysUntilExpiry: l.daysUntilExpiry }));
    return r.facilityId === p.recipientId ? { ...r, batches: [...r.batches, ...moved] } : r;
  });
  const cost = state.medicines.find((m) => m.id === p.medicineId)?.unitCost ?? 0;
  const savings = Math.round(p.expiryUnitsSaved * cost);
  const log = { id: `AUD-${state.audit.length + 1}`, at, message: `Dispatched ${p.quantity} units, ${p.donorId} to ${p.recipientId}`, savingsUsd: savings };
  return { ...state, inventory, transfers: [...state.transfers, { ...p, status: 'IN_TRANSIT' }], audit: [...state.audit, log], toast: `Transfer ${p.id} dispatched` };
}

function applyCustom(state: AppState, w: CustomWorkspace): AppState {
  if (w.facilities.length === 0 || w.medicines.length === 0 || w.inventory.length === 0) return { ...state, toast: 'Custom workspace needs facilities, medicines and stock.' };
  return { ...state, mode: 'USER_CUSTOM', brand: sanitizeDisplayText(w.brand, 40) || state.brand, tagline: sanitizeDisplayText(w.tagline, 80),
    facilities: w.facilities, medicines: w.medicines, inventory: w.inventory, transfers: [], orders: [], incoming: {}, toast: 'Custom workspace launched' };
}

function applyOrder(state: AppState, o: ProcurementOrder, at: string): AppState {
  const log = { id: `AUD-${state.audit.length + 1}`, at, message: `Ordered ${o.quantity} units (${o.medicineId})`, savingsUsd: 0 };
  return { ...state, orders: [...state.orders, { ...o, status: 'ORDERED' }], audit: [...state.audit, log],
    incoming: { ...state.incoming, [o.medicineId]: (state.incoming[o.medicineId] ?? 0) + o.quantity }, toast: `${o.id} ordered` };
}

function completeTransfer(state: AppState, id: string, at: string): AppState {
  if (!state.transfers.some((t) => t.id === id && t.status === 'IN_TRANSIT')) return state;
  const log = { id: `AUD-${state.audit.length + 1}`, at, message: `Delivered ${id}`, savingsUsd: 0 };
  return { ...state, transfers: state.transfers.map((t) => (t.id === id ? { ...t, status: 'COMPLETED' as const } : t)), audit: [...state.audit, log], toast: `${id} delivered` };
}

/** Pure reducer. @param state current state @param action transition @returns next state */
export function workspaceReducer(state: AppState, action: WorkspaceAction): AppState {
  switch (action.type) {
    case 'SET_MODE': return action.mode === 'AUTO_GENERATED' ? createProceduralScenario(state.seed) : { ...state, mode: action.mode };
    case 'REROLL_SCENARIO': return createProceduralScenario(state.seed + 1);
    case 'APPLY_CUSTOM_WORKSPACE': return applyCustom(state, action.workspace);
    case 'EXECUTE_TRANSFER': return applyTransfer(state, action.proposal, action.at);
    case 'COMPLETE_TRANSFER': return completeTransfer(state, action.id, action.at);
    case 'APPROVE_PROCUREMENT_ORDER': return applyOrder(state, action.order, action.at);
    case 'UPDATE_SIMULATION_PARAMS': return { ...state, params: {
      demandSurgePercent: clampFiniteNumber(action.params.demandSurgePercent, -20, 150, 0),
      leadTimeDelayDays: clampFiniteNumber(action.params.leadTimeDelayDays, 0, 7, 0) } };
  }
}
