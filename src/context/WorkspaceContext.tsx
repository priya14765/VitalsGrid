import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, type ReactElement, type ReactNode } from 'react';
import { workspaceReducer, type CustomWorkspace } from './workspaceReducer';
import { STORAGE_KEY } from '../constants/clinicalRules';
import { planProcurement } from '../engine/procurementEngine';
import { proposeTransfers } from '../engine/redistributionEngine';
import { isAppState, type AppState, type ProcurementOrder, type TransferProposal, type WorkspaceMode } from '../types/domain';
import { createProceduralScenario } from '../utils/scenarioFactory';
import { readValidatedStorage } from '../utils/security';

/** Everything the UI can read or do. */
export interface WorkspaceApi {
  readonly state: AppState; readonly proposals: readonly TransferProposal[]; readonly suggestedOrders: readonly ProcurementOrder[]
  readonly setMode: (mode: WorkspaceMode) => void; readonly reroll: () => void
  readonly executeTransfer: (proposal: TransferProposal) => void; readonly approveOrder: (order: ProcurementOrder) => void
  readonly completeTransfer: (id: string) => void
  readonly applyCustom: (workspace: CustomWorkspace) => void
  readonly setParams: (demandSurgePercent: number, leadTimeDelayDays: number) => void
}
const Ctx = createContext<WorkspaceApi | null>(null);
const now = (): string => new Date().toISOString();

/** Provides persisted workspace state. @param props children @returns provider element */
export function WorkspaceProvider({ children }: { readonly children: ReactNode }): ReactElement {
  const [state, dispatch] = useReducer(workspaceReducer, undefined, () => readValidatedStorage(STORAGE_KEY, isAppState, createProceduralScenario(1)));
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* storage blocked or full: keep running in memory */ }
  }, [state]);
  const proposals = useMemo(() => proposeTransfers(state), [state]);
  const suggestedOrders = useMemo(() => planProcurement(state).filter((o) => !state.orders.some((x) => x.id === o.id)), [state]);
  const setMode = useCallback((mode: WorkspaceMode) => dispatch({ type: 'SET_MODE', mode }), []);
  const reroll = useCallback(() => dispatch({ type: 'REROLL_SCENARIO' }), []);
  const executeTransfer = useCallback((proposal: TransferProposal) => dispatch({ type: 'EXECUTE_TRANSFER', proposal, at: now() }), []);
  const approveOrder = useCallback((order: ProcurementOrder) => dispatch({ type: 'APPROVE_PROCUREMENT_ORDER', order, at: now() }), []);
  const completeTransfer = useCallback((id: string) => dispatch({ type: 'COMPLETE_TRANSFER', id, at: now() }), []);
  const applyCustom = useCallback((workspace: CustomWorkspace) => dispatch({ type: 'APPLY_CUSTOM_WORKSPACE', workspace }), []);
  const setParams = useCallback((demandSurgePercent: number, leadTimeDelayDays: number) =>
    dispatch({ type: 'UPDATE_SIMULATION_PARAMS', params: { demandSurgePercent, leadTimeDelayDays } }), []);
  const api = useMemo(() => ({ state, proposals, suggestedOrders, setMode, reroll, executeTransfer, approveOrder, setParams, applyCustom, completeTransfer }),
    [state, proposals, suggestedOrders, setMode, reroll, executeTransfer, approveOrder, setParams, applyCustom, completeTransfer]);
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

/** Reads the workspace. @returns the API @throws Error when used outside WorkspaceProvider */
export function useWorkspace(): WorkspaceApi {
  const api = useContext(Ctx);
  if (!api) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return api;
}
