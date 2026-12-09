import { isValidCsvRow, type CsvInventoryRow } from '../types/domain';

/** Strips tags, script vectors and control characters. @param input raw text @param maxLength cap @returns safe text */
export function sanitizeDisplayText(input: string, maxLength = 120): string {
  const noTags = input.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<[^>]*>/g, '').replace(/javascript:/gi, '');
  return Array.from(noTags).filter((c) => c.charCodeAt(0) > 31 && c.charCodeAt(0) !== 127).join('').trim().slice(0, maxLength);
}

/** Neutralises spreadsheet formula prefixes. @param cell text cell @returns cell safe to export */
export function sanitizeCsvFormula(cell: string): string {
  return /^[=+\-@\t\r]/.test(cell) ? `'${cell}` : cell;
}

/** Coerces to a finite number inside a range. @param value any input @param min lower @param max upper @param fallback used when not finite @returns number */
export function clampFiniteNumber(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

function toCandidate(cells: readonly string[]): unknown {
  return {
    medicine: sanitizeDisplayText(cells[0] ?? '', 60), facility: sanitizeDisplayText(cells[1] ?? '', 60),
    batchId: sanitizeDisplayText(cells[2] ?? '', 30), quantity: Number(cells[3]),
    daysUntilExpiry: Number(cells[4]), dailyBurn: Number(cells[5]),
  };
}

/** Parses CSV (medicine,facility,batchId,quantity,daysUntilExpiry,dailyBurn). @param rawCsv file text @returns valid rows and per-line errors */
export function parseValidatedCsv(rawCsv: string): { validRows: readonly CsvInventoryRow[]; rowErrors: readonly string[] } {
  const validRows: CsvInventoryRow[] = [];
  const rowErrors: string[] = [];
  rawCsv.split(/\r?\n/).slice(1).forEach((line, i) => {
    if (line.trim() === '') return;
    const candidate = toCandidate(line.split(','));
    if (isValidCsvRow(candidate)) validRows.push(candidate);
    else rowErrors.push(`Line ${i + 2}: expected 6 valid columns`);
  });
  return { validRows, rowErrors };
}

/** Reads and validates JSON from localStorage. @param key storage key @param guard type guard @param fallback used on any failure @returns validated value */
export function readValidatedStorage<T>(key: string, guard: (val: unknown) => val is T, fallback: T): T {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    return guard(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}
