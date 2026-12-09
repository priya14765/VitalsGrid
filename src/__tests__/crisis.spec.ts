import { describe, expect, it } from 'vitest';
import { crisisMatrix } from '../utils/crisisMatrix';
import { createProceduralScenario } from '../utils/scenarioFactory';

describe('crisisMatrix', () => {
  const rows = crisisMatrix(createProceduralScenario(1));
  const find = (label: string) => rows.find((r) => r.label.startsWith(label));
  it('the plan never does worse than doing nothing', () => {
    rows.forEach((r) => expect(r.withPlan).toBeLessThanOrEqual(r.doNothing));
  });
  it('an outbreak is at least as bad as baseline', () => {
    expect(find('Outbreak Surge')?.doNothing ?? 0).toBeGreaterThanOrEqual(find('Normal')?.doNothing ?? 99);
  });
  it('a supplier delay never reduces late orders', () => {
    expect(find('Monsoon')?.lateOrders ?? 0).toBeGreaterThanOrEqual(find('Normal')?.lateOrders ?? 99);
  });
});
