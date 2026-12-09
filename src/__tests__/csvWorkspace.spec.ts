import { describe, expect, it } from 'vitest';
import { workspaceReducer } from '../context/workspaceReducer';
import { buildWorkspaceFromCsv, csvCell, inventoryToCsv, SAMPLE_CSV } from '../utils/csvWorkspace';
import { parseValidatedCsv } from '../utils/security';
import { createProceduralScenario } from '../utils/scenarioFactory';

describe('csvWorkspace', () => {
  const state = createProceduralScenario(1);
  it('round-trips the generated network through CSV', () => {
    const { validRows, rowErrors } = parseValidatedCsv(inventoryToCsv(state));
    expect(rowErrors).toHaveLength(0);
    const ws = buildWorkspaceFromCsv(validRows);
    expect(ws.facilities).toHaveLength(4);
    expect(ws.medicines).toHaveLength(24);
    expect(ws.inventory).toHaveLength(state.inventory.length);
  });
  it('neutralises formulas and commas in exported cells', () => {
    expect(csvCell('=1+1')).toBe("'=1+1");
    expect(csvCell('A, B')).toBe('A  B');
  });
  it('applies a custom workspace and rejects an empty one', () => {
    const ws = buildWorkspaceFromCsv(parseValidatedCsv(SAMPLE_CSV).validRows);
    const next = workspaceReducer(state, { type: 'APPLY_CUSTOM_WORKSPACE', workspace: { brand: '<b>MyCo</b>', tagline: 'Hi', ...ws } });
    expect(next.mode).toBe('USER_CUSTOM');
    expect(next.brand).toBe('MyCo');
    const empty = workspaceReducer(state, { type: 'APPLY_CUSTOM_WORKSPACE', workspace: { brand: 'x', tagline: '', facilities: [], medicines: [], inventory: [] } });
    expect(empty.mode).toBe('AUTO_GENERATED');
  });
});
