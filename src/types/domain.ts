/** Risk tier of one inventory row. */
export type RiskTier = 'CRITICAL' | 'EXPIRING' | 'SURPLUS' | 'OPTIMAL';
/** Whether data is procedurally generated or user supplied. */
export type WorkspaceMode = 'AUTO_GENERATED' | 'USER_CUSTOM';
/** Lifecycle of a transfer proposal. */
export type TransferStatus = 'PROPOSED' | 'IN_TRANSIT' | 'COMPLETED';
/** One stock lot. */
export interface Batch { readonly id: string; readonly quantity: number; readonly daysUntilExpiry: number }
/** A hospital node on the regional map. */
export interface Facility { readonly id: string; readonly name: string; readonly x: number; readonly y: number; readonly hasColdChainFleet: boolean }
/** A tracked medicine. */
export interface Medicine { readonly id: string; readonly name: string; readonly requiresColdChain: boolean; readonly unitCost: number; readonly supplierLeadTimeDays: number }
/** Stock of one medicine at one facility. */
export interface InventoryRow { readonly medicineId: string; readonly facilityId: string; readonly dailyBurn: number; readonly batches: readonly Batch[] }
/** Digital-twin stress parameters. */
export interface SimulationParams { readonly demandSurgePercent: number; readonly leadTimeDelayDays: number }
/** Units taken from one lot. */
export interface TransferLot { readonly batchId: string; readonly quantity: number; readonly daysUntilExpiry: number }
/** Weighted score parts (0-40, 0-30, 0-20, 0-10). */
export interface ScoreParts { readonly urgency: number; readonly wastage: number; readonly logistics: number; readonly buffer: number }
/** A proposed or executed transfer. */
export interface TransferProposal {
  readonly id: string; readonly medicineId: string; readonly donorId: string; readonly recipientId: string
  readonly quantity: number; readonly lots: readonly TransferLot[]; readonly transitHours: number
  readonly expiryUnitsSaved: number; readonly score: number; readonly scoreParts: ScoreParts; readonly status: TransferStatus
}
/** A purchase order. */
export interface ProcurementOrder { readonly id: string; readonly medicineId: string; readonly quantity: number; readonly leadDays: number; readonly status: 'SUGGESTED' | 'ORDERED' }
/** Immutable audit entry. */
export interface AuditLogItem { readonly id: string; readonly at: string; readonly message: string; readonly savingsUsd: number }
/** Whole application state. */
export interface AppState {
  readonly mode: WorkspaceMode; readonly seed: number; readonly brand: string; readonly tagline: string
  readonly facilities: readonly Facility[]; readonly medicines: readonly Medicine[]; readonly inventory: readonly InventoryRow[]
  readonly params: SimulationParams; readonly transfers: readonly TransferProposal[]; readonly orders: readonly ProcurementOrder[]
  readonly incoming: Readonly<Record<string, number>>; readonly audit: readonly AuditLogItem[]; readonly toast: string
}
/** One validated CSV batch row. */
export interface CsvInventoryRow { readonly medicine: string; readonly facility: string; readonly batchId: string; readonly quantity: number; readonly daysUntilExpiry: number; readonly dailyBurn: number }

const isRec = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isText = (v: unknown): v is string => typeof v === 'string' && v.length > 0;

/** Runtime guard for persisted state. @param v unknown value @returns true when v has the AppState shape */
export function isAppState(v: unknown): v is AppState {
  if (!isRec(v) || !isRec(v['params']) || !isRec(v['incoming'])) return false;
  const lists = ['facilities', 'medicines', 'inventory', 'transfers', 'orders', 'audit'];
  return (v['mode'] === 'AUTO_GENERATED' || v['mode'] === 'USER_CUSTOM') && isNum(v['seed']) && isText(v['brand'])
    && lists.every((k) => Array.isArray(v[k])) && isNum(v['params']['demandSurgePercent']) && isNum(v['params']['leadTimeDelayDays']);
}

/** Runtime guard for CSV rows. @param v candidate row @returns true when all fields are valid */
export function isValidCsvRow(v: unknown): v is CsvInventoryRow {
  return isRec(v) && isText(v['medicine']) && isText(v['facility']) && isText(v['batchId'])
    && isNum(v['quantity']) && v['quantity'] >= 0 && isNum(v['daysUntilExpiry']) && v['daysUntilExpiry'] >= 0
    && isNum(v['dailyBurn']) && v['dailyBurn'] > 0;
}

/** Filters offered by the inventory ledger. */
export type InventoryFilter = 'ALL' | 'CRITICAL' | 'EXPIRING' | 'SURPLUS' | 'COLD';
