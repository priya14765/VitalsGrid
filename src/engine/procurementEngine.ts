import type { AppState, ProcurementOrder } from '../types/domain';
import { effectiveBurn, totalStock } from './forecastEngine';

/** Lead-time-aware order planner. @param state workspace @returns suggested orders, largest first */
export function planProcurement(state: AppState): readonly ProcurementOrder[] {
  const orders: ProcurementOrder[] = [];
  for (const m of state.medicines) {
    const rows = state.inventory.filter((r) => r.medicineId === m.id);
    const burn = rows.reduce((s, r) => s + effectiveBurn(r.dailyBurn, state.params.demandSurgePercent), 0);
    const stock = rows.reduce((s, r) => s + totalStock(r.batches), 0) + (state.incoming[m.id] ?? 0);
    const lead = m.supplierLeadTimeDays + state.params.leadTimeDelayDays;
    if (stock >= burn * (lead + 14)) continue;
    orders.push({ id: `PO-${m.id}`, medicineId: m.id, quantity: Math.ceil(burn * (lead + 21) - stock), leadDays: lead, status: 'SUGGESTED' });
  }
  return orders.sort((a, b) => b.quantity - a.quantity);
}
