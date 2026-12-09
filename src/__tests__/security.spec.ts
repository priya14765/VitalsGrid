import { describe, expect, it } from 'vitest';
import { clampFiniteNumber, parseValidatedCsv, readValidatedStorage, sanitizeCsvFormula, sanitizeDisplayText } from '../utils/security';
import { isAppState } from '../types/domain';
import { createProceduralScenario } from '../utils/scenarioFactory';

describe('security', () => {
  it('strips scripts, tags and control characters', () => {
    expect(sanitizeDisplayText('<script>alert(1)</script>Hi <b>there</b>\u0000')).toBe('Hi there');
  });
  it('neutralises spreadsheet formulas', () => {
    expect(sanitizeCsvFormula('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(sanitizeCsvFormula('Insulin')).toBe('Insulin');
  });
  it('clamps non-finite and out-of-range numbers', () => {
    expect(clampFiniteNumber('abc', 0, 10, 3)).toBe(3);
    expect(clampFiniteNumber(99, 0, 10, 3)).toBe(10);
    expect(clampFiniteNumber(Infinity, 0, 10, 3)).toBe(3);
  });
  it('rejects malformed CSV rows and keeps valid ones', () => {
    const csv = 'medicine,facility,batchId,quantity,daysUntilExpiry,dailyBurn\nInsulin,A,B1,10,30,1.5\nbad,row\nX,A,B2,-5,10,1';
    const r = parseValidatedCsv(csv);
    expect(r.validRows).toHaveLength(1);
    expect(r.rowErrors).toHaveLength(2);
  });
  it('falls back on corrupted or invalid stored JSON', () => {
    const store = new Map<string, string>([['k', '{not json'], ['ok', JSON.stringify(createProceduralScenario(1))]]);
    const fake = { getItem: (k: string): string | null => store.get(k) ?? null };
    Object.defineProperty(globalThis, 'localStorage', { value: fake, configurable: true });
    const fb = createProceduralScenario(9);
    expect(readValidatedStorage('k', isAppState, fb)).toBe(fb);
    expect(readValidatedStorage('ok', isAppState, fb).seed).toBe(1);
  });
});
