import type { AppState, Batch, CsvInventoryRow, Facility, InventoryRow, Medicine } from '../types/domain';
import { sanitizeCsvFormula } from './security';

const SITES: readonly (readonly [number, number])[] = [[110, 200], [320, 90], [500, 225], [430, 50]];
/** CSV header used for import and export. */
export const CSV_HEADER = 'medicine,facility,batchId,quantity,daysUntilExpiry,dailyBurn';
/** Three example rows for the template. */
export const SAMPLE_CSV = `${CSV_HEADER}\nInsulin Glargine,North Clinic,BX-101,60,22,1.5\nInsulin Glargine,North Clinic,BX-102,40,150,1.5\nInsulin Glargine,City Hospital,BX-201,5,200,1.25`;

/** Makes one text cell safe for CSV. @param text raw text @returns text without commas or newlines and without formula prefixes */
export function csvCell(text: string): string {
  return sanitizeCsvFormula(text.replace(/[,\r\n]/g, ' '));
}

function rowFor(rows: readonly CsvInventoryRow[], m: Medicine, f: Facility): InventoryRow | null {
  const mine = rows.filter((r) => r.medicine === m.name && r.facility === f.name);
  const first = mine[0];
  if (!first) return null;
  const batches = mine.map((r): Batch => ({ id: r.batchId, quantity: r.quantity, daysUntilExpiry: r.daysUntilExpiry }));
  return { medicineId: m.id, facilityId: f.id, dailyBurn: first.dailyBurn, batches };
}

/** Builds facilities, medicines and stock from validated rows (max 4 facilities, 60 medicines). @param rows validated CSV rows @returns workspace data */
export function buildWorkspaceFromCsv(rows: readonly CsvInventoryRow[]): Pick<AppState, 'facilities' | 'medicines' | 'inventory'> {
  const facilities = [...new Set(rows.map((r) => r.facility))].slice(0, 4).map((name, i): Facility =>
    ({ id: `F${i + 1}`, name, x: SITES[i]?.[0] ?? 100, y: SITES[i]?.[1] ?? 100, hasColdChainFleet: true }));
  const medicines = [...new Set(rows.map((r) => r.medicine))].slice(0, 60).map((name, i): Medicine =>
    ({ id: `M${String(i + 1).padStart(2, '0')}`, name, requiresColdChain: false, unitCost: 1, supplierLeadTimeDays: 3 }));
  const inventory = medicines.flatMap((m) => facilities.map((f) => rowFor(rows, m, f))).filter((r): r is InventoryRow => r !== null);
  return { facilities, medicines, inventory };
}

/** Exports the current stock, one row per batch. @param state workspace @returns formula-safe CSV text */
export function inventoryToCsv(state: AppState): string {
  const name = (list: readonly { id: string; name: string }[], id: string): string => csvCell(list.find((x) => x.id === id)?.name ?? id);
  const lines = state.inventory.flatMap((r) => r.batches.map((b) =>
    [name(state.medicines, r.medicineId), name(state.facilities, r.facilityId), csvCell(b.id), b.quantity, b.daysUntilExpiry, r.dailyBurn].join(',')));
  return [CSV_HEADER, ...lines].join('\n');
}
