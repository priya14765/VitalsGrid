import type { AppState, Batch, Facility, InventoryRow, Medicine, TransferLot, TransferProposal } from '../types/domain';
import { DONOR_SAFETY_BUFFER_DAYS, MAX_TRANSIT_HOURS, STOCKOUT_CRITICAL_DAYS, TARGET_REPLENISHMENT_DAYS } from '../constants/clinicalRules';
import { effectiveBurn, runwayDays, totalStock } from './forecastEngine';
import { totalWastage } from './expiryEngine';

/** Transit time between facilities. @param a origin @param b destination @returns hours */
export function transitHours(a: Facility, b: Facility): number {
  return (Math.hypot(a.x - b.x, a.y - b.y) * 0.3) / 45 + 0.4;
}

/** Takes units earliest-expiry first. @param batches donor lots @param quantity units wanted @returns lots to move */
export function allocateFefo(batches: readonly Batch[], quantity: number): readonly TransferLot[] {
  let left = quantity;
  const lots: TransferLot[] = [];
  for (const b of [...batches].sort((x, y) => x.daysUntilExpiry - y.daysUntilExpiry)) {
    const take = Math.min(left, b.quantity);
    if (take > 0) lots.push({ batchId: b.id, quantity: take, daysUntilExpiry: b.daysUntilExpiry });
    left -= take;
  }
  return lots;
}

function burnOf(state: AppState, row: InventoryRow): number {
  return effectiveBurn(row.dailyBurn, state.params.demandSurgePercent);
}

function buildProposal(state: AppState, r: InventoryRow, d: InventoryRow, q: number, hours: number): TransferProposal {
  const saved = Math.min(q, totalWastage(d.batches, burnOf(state, d)));
  const donorAfter = runwayDays(totalStock(d.batches) - q, burnOf(state, d));
  const urgency = Math.round(40 * (1 - Math.min(runwayDays(totalStock(r.batches), burnOf(state, r)), 7) / 7));
  const wastage = Math.round(30 * Math.min(1, saved / q));
  const logistics = Math.max(0, Math.round(20 * (1 - hours / MAX_TRANSIT_HOURS)));
  const buffer = donorAfter >= 21 ? 10 : donorAfter >= DONOR_SAFETY_BUFFER_DAYS ? 7 : 0;
  return {
    id: `TR-${r.medicineId}-${d.facilityId}-${r.facilityId}`, medicineId: r.medicineId, donorId: d.facilityId,
    recipientId: r.facilityId, quantity: q, lots: allocateFefo(d.batches, q), transitHours: Math.round(hours * 10) / 10,
    expiryUnitsSaved: saved, score: urgency + wastage + logistics + buffer, status: 'PROPOSED',
    scoreParts: { urgency, wastage, logistics, buffer },
  };
}

function bestForRecipient(state: AppState, r: InventoryRow, med: Medicine): TransferProposal | null {
  const need = Math.ceil(TARGET_REPLENISHMENT_DAYS * burnOf(state, r) - totalStock(r.batches));
  const rFac = state.facilities.find((f) => f.id === r.facilityId);
  let best: TransferProposal | null = null;
  for (const d of state.inventory) {
    const dFac = state.facilities.find((f) => f.id === d.facilityId);
    if (!rFac || !dFac || d.medicineId !== r.medicineId || d.facilityId === r.facilityId) continue;
    if (med.requiresColdChain && !dFac.hasColdChainFleet) continue;
    const hours = transitHours(dFac, rFac);
    const avail = Math.max(0, Math.floor(totalStock(d.batches) - DONOR_SAFETY_BUFFER_DAYS * burnOf(state, d)));
    const q = Math.min(need, avail);
    if (hours > MAX_TRANSIT_HOURS || q <= 0) continue;
    const p = buildProposal(state, r, d, q, hours);
    if (!best || p.score > best.score) best = p;
  }
  return best;
}

/** Multi-constraint optimizer. @param state current workspace @returns best proposal per deficit row, highest score first */
export function proposeTransfers(state: AppState): readonly TransferProposal[] {
  const out: TransferProposal[] = [];
  for (const r of state.inventory) {
    const med = state.medicines.find((m) => m.id === r.medicineId);
    if (!med || runwayDays(totalStock(r.batches), burnOf(state, r)) > STOCKOUT_CRITICAL_DAYS) continue;
    const p = bestForRecipient(state, r, med);
    if (p) out.push(p);
  }
  return out.sort((a, b) => b.score - a.score);
}

function rowsOf(state: AppState, p: TransferProposal): { r: InventoryRow; d: InventoryRow } | null {
  const r = state.inventory.find((x) => x.medicineId === p.medicineId && x.facilityId === p.recipientId);
  const d = state.inventory.find((x) => x.medicineId === p.medicineId && x.facilityId === p.donorId);
  return r && d ? { r, d } : null;
}

/** Units the donor holds. @param state workspace @param p proposal @returns donor stock, 0 if unknown */
export function donorStock(state: AppState, p: TransferProposal): number {
  const x = rowsOf(state, p);
  return x ? totalStock(x.d.batches) : 0;
}

/** Donor cover after the transfer. @param state workspace @param p proposal @returns days of cover */
export function donorRunwayAfter(state: AppState, p: TransferProposal): number {
  const x = rowsOf(state, p);
  return x ? runwayDays(totalStock(x.d.batches) - p.quantity, burnOf(state, x.d)) : 0;
}

/** Rebuilds a proposal for a different quantity (FEFO lots and score recomputed). @param state workspace @param p proposal @param quantity wanted units @returns new proposal, quantity clamped to 1..donor stock-1 */
export function withQuantity(state: AppState, p: TransferProposal, quantity: number): TransferProposal {
  const x = rowsOf(state, p);
  const rf = state.facilities.find((f) => f.id === p.recipientId);
  const df = state.facilities.find((f) => f.id === p.donorId);
  if (!x || !rf || !df) return p;
  const q = Math.max(1, Math.min(Math.floor(quantity), totalStock(x.d.batches) - 1));
  return buildProposal(state, x.r, x.d, q, transitHours(df, rf));
}
