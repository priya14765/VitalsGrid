import { describe, expect, it } from 'vitest';
import { workspaceReducer } from '../context/workspaceReducer';
import { planBenefit, timeline } from '../engine/counterfactualEngine';
import { proposeTransfers } from '../engine/redistributionEngine';
import { createProceduralScenario } from '../utils/scenarioFactory';

describe('counterfactualEngine', () => {
  const base = createProceduralScenario(1);
  const planned = proposeTransfers(base).reduce((s, p) => workspaceReducer(s, { type: 'EXECUTE_TRANSFER', proposal: p, at: 't' }), base);
  it('never makes stockouts worse and prevents some by day 14', () => {
    const a = timeline(base);
    const b = timeline(planned);
    expect(a).toHaveLength(15);
    a.forEach((m, i) => expect(b[i]?.stockoutRows ?? 99).toBeLessThanOrEqual(m.stockoutRows));
    const [a14, b14] = [a[14], b[14]];
    expect(a14 && b14 ? planBenefit(a14, b14).stockoutsPrevented : 0).toBeGreaterThan(0);
  });
  it('starts with no stockouts today', () => { expect(timeline(base)[0]?.stockoutRows).toBe(0); });
});
