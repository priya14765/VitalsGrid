import { describe, expect, it } from 'vitest';
import { deductFefo, workspaceReducer } from '../context/workspaceReducer';
import { proposeTransfers } from '../engine/redistributionEngine';
import { totalStock } from '../engine/forecastEngine';
import { createProceduralScenario } from '../utils/scenarioFactory';

const stockAt = (s: ReturnType<typeof createProceduralScenario>, med: string, fac: string): number =>
  totalStock(s.inventory.find((r) => r.medicineId === med && r.facilityId === fac)?.batches ?? []);

describe('workspaceReducer', () => {
  it('executes a transfer atomically with FEFO deduction and an audit entry', () => {
    const s0 = createProceduralScenario(1);
    const p = proposeTransfers(s0)[0];
    expect(p).toBeDefined();
    if (!p) return;
    const s1 = workspaceReducer(s0, { type: 'EXECUTE_TRANSFER', proposal: p, at: '2026-12-08T10:00:00Z' });
    expect(stockAt(s1, p.medicineId, p.donorId)).toBe(stockAt(s0, p.medicineId, p.donorId) - p.quantity);
    expect(stockAt(s1, p.medicineId, p.recipientId)).toBe(stockAt(s0, p.medicineId, p.recipientId) + p.quantity);
    expect(s1.transfers[0]?.status).toBe('IN_TRANSIT');
    expect(s1.audit).toHaveLength(1);
    expect(s1.toast).toContain('dispatched');
  });
  it('deducts the earliest-expiring lot first', () => {
    const left = deductFefo([{ id: 'late', quantity: 10, daysUntilExpiry: 90 }, { id: 'soon', quantity: 10, daysUntilExpiry: 5 }], 12);
    expect(left).toEqual([{ id: 'late', quantity: 8, daysUntilExpiry: 90 }]);
  });
  it('clamps simulation params and re-rolls deterministically', () => {
    const s = createProceduralScenario(1);
    expect(workspaceReducer(s, { type: 'UPDATE_SIMULATION_PARAMS', params: { demandSurgePercent: 900, leadTimeDelayDays: -3 } }).params).toEqual({ demandSurgePercent: 150, leadTimeDelayDays: 0 });
    expect(workspaceReducer(s, { type: 'REROLL_SCENARIO' })).toEqual(createProceduralScenario(2));
  });
});
