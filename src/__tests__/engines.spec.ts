import { describe, expect, it } from 'vitest';
import { depletionTrajectory, effectiveBurn, runwayDays, weightedMovingAverage } from '../engine/forecastEngine';
import { simulateFefo, totalWastage } from '../engine/expiryEngine';
import { proposeTransfers } from '../engine/redistributionEngine';
import { planProcurement } from '../engine/procurementEngine';
import { createProceduralScenario } from '../utils/scenarioFactory';
import { totalStock } from '../engine/forecastEngine';

describe('forecastEngine', () => {
  it('computes runway and a 14-day trajectory', () => {
    expect(runwayDays(5, 1.25)).toBe(4);
    expect(depletionTrajectory(5, 1.25)).toEqual([5, 1, 0, 0]);
    expect(effectiveBurn(2, 50)).toBe(3);
  });
  it('guards zero burn and weights recent days more', () => {
    expect(runwayDays(100, 0)).toBe(999);
    expect(weightedMovingAverage([1, 3])).toBeCloseTo(7 / 3);
  });
});

describe('expiryEngine', () => {
  const lots = [{ id: 'B2', quantity: 40, daysUntilExpiry: 150 }, { id: 'B1', quantity: 60, daysUntilExpiry: 22 }];
  it('finds the silent 27-unit expiry trap in FEFO order', () => {
    const sim = simulateFefo(lots, 1.5);
    expect(sim[0]).toEqual({ batchId: 'B1', unconsumed: 27 });
    expect(totalWastage(lots, 1.5)).toBe(27);
  });
});

describe('redistributionEngine', () => {
  const state = createProceduralScenario(1);
  it('only proposes transfers that keep the donor 14-day buffer and score 0-100', () => {
    const proposals = proposeTransfers(state);
    expect(proposals.length).toBeGreaterThan(0);
    for (const p of proposals) {
      const donor = state.inventory.find((r) => r.medicineId === p.medicineId && r.facilityId === p.donorId);
      expect(donor).toBeDefined();
      expect(totalStock(donor?.batches ?? []) - p.quantity).toBeGreaterThanOrEqual(14 * (donor?.dailyBurn ?? 0) - 1);
      expect(p.score).toBeGreaterThanOrEqual(0);
      expect(p.score).toBeLessThanOrEqual(100);
    }
  });
  it('skips cold-chain medicines when no donor has a cold-chain fleet', () => {
    const noFleet = { ...state, facilities: state.facilities.map((f) => ({ ...f, hasColdChainFleet: false })),
      medicines: state.medicines.map((m) => ({ ...m, requiresColdChain: true })) };
    expect(proposeTransfers(noFleet)).toHaveLength(0);
  });
  it('re-roll seeds change stockout severity and recommendation match scores', () => {
    const first = proposeTransfers(createProceduralScenario(1));
    const rerolled = proposeTransfers(createProceduralScenario(2));
    expect(first.map((proposal) => proposal.score)).not.toEqual(rerolled.map((proposal) => proposal.score));
    expect(createProceduralScenario(2).inventory.filter((row) => row.facilityId === 'F1' || row.facilityId === 'F4')
      .filter((row) => row.batches.reduce((sum, batch) => sum + batch.quantity, 0) / row.dailyBurn <= 7).length).toBeGreaterThanOrEqual(2);
  });
});

describe('procurementEngine', () => {
  it('orders ceil(burn*(lead+21) - stock) when stock is short', () => {
    const base = createProceduralScenario(1);
    const state = { ...base, medicines: base.medicines.slice(0, 1), inventory: [{ medicineId: 'M01', facilityId: 'F1', dailyBurn: 2, batches: [{ id: 'x', quantity: 10, daysUntilExpiry: 90 }] }] };
    const order = planProcurement(state)[0];
    const lead = state.medicines[0]?.supplierLeadTimeDays ?? 0;
    expect(order?.quantity).toBe(Math.ceil(2 * (lead + 21) - 10));
  });
});
