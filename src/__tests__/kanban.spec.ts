import { describe, expect, it } from 'vitest';
import { workspaceReducer } from '../context/workspaceReducer';
import { donorRunwayAfter, donorStock, proposeTransfers, withQuantity } from '../engine/redistributionEngine';
import { createProceduralScenario } from '../utils/scenarioFactory';

describe('kanban and quantity slider', () => {
  const state = createProceduralScenario(1);
  const p = proposeTransfers(state)[0];
  it('rebuilds a proposal for a new quantity with matching FEFO lots', () => {
    expect(p).toBeDefined();
    if (!p) return;
    const q = withQuantity(state, p, 10);
    expect(q.quantity).toBe(10);
    expect(q.lots.reduce((s, l) => s + l.quantity, 0)).toBe(10);
    expect(q.score).toBeGreaterThanOrEqual(0);
    expect(q.score).toBeLessThanOrEqual(100);
  });
  it('clamps to donor stock and flags a buffer breach for oversized transfers', () => {
    if (!p) return;
    const big = withQuantity(state, p, 10_000);
    expect(big.quantity).toBe(donorStock(state, p) - 1);
    expect(donorRunwayAfter(state, big)).toBeLessThan(14);
  });
  it('moves a transfer from in transit to completed once', () => {
    if (!p) return;
    const s1 = workspaceReducer(state, { type: 'EXECUTE_TRANSFER', proposal: p, at: 't' });
    const s2 = workspaceReducer(s1, { type: 'COMPLETE_TRANSFER', id: p.id, at: 't' });
    expect(s2.transfers[0]?.status).toBe('COMPLETED');
    expect(workspaceReducer(s2, { type: 'COMPLETE_TRANSFER', id: p.id, at: 't' })).toBe(s2);
  });
});
