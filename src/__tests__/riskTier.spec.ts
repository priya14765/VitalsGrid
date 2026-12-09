import { describe, expect, it } from 'vitest';
import { riskTier } from '../engine/riskTier';
import { createProceduralScenario } from '../utils/scenarioFactory';

describe('riskTier', () => {
  const state = createProceduralScenario(1);
  const count = (surge: number, tier: string): number =>
    state.inventory.filter((r) => riskTier(r, { demandSurgePercent: surge, leadTimeDelayDays: 0 }) === tier).length;
  it('finds the planted stockouts and expiry traps', () => {
    expect(count(0, 'CRITICAL')).toBeGreaterThanOrEqual(3);
    expect(count(0, 'EXPIRING')).toBeGreaterThanOrEqual(1);
  });
  it('a demand surge never reduces the critical count', () => {
    expect(count(90, 'CRITICAL')).toBeGreaterThanOrEqual(count(0, 'CRITICAL'));
  });
});
