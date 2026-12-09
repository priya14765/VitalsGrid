import type { AppState, Batch } from '../types/domain';
import { effectiveBurn, totalStock } from './forecastEngine';
import { simulateFefo } from './expiryEngine';

/** Network snapshot on one future day. */
export interface DayMetrics { readonly day: number; readonly stockoutRows: number; readonly expiredUnits: number; readonly unitsOnHand: number }

function expiredBy(batches: readonly Batch[], burn: number, day: number): number {
  const expiry = new Map(batches.map((b) => [b.id, b.daysUntilExpiry]));
  return simulateFefo(batches, burn).reduce((s, w) => s + ((expiry.get(w.batchId) ?? Infinity) <= day ? w.unconsumed : 0), 0);
}

/** Projects the whole network to a day. @param state workspace @param day days from now @returns stockout rows, expired units and units on hand */
export function metricsAtDay(state: AppState, day: number): DayMetrics {
  let stockoutRows = 0;
  let expiredUnits = 0;
  let unitsOnHand = 0;
  for (const r of state.inventory) {
    const burn = effectiveBurn(r.dailyBurn, state.params.demandSurgePercent);
    const stock = totalStock(r.batches);
    if (stock - burn * day <= 0) stockoutRows += 1;
    unitsOnHand += Math.max(0, Math.round(stock - burn * day));
    expiredUnits += expiredBy(r.batches, burn, day);
  }
  return { day, stockoutRows, expiredUnits, unitsOnHand };
}

/** Day-by-day projection. @param state workspace @param horizon last day @returns metrics for days 0..horizon */
export function timeline(state: AppState, horizon = 14): readonly DayMetrics[] {
  return Array.from({ length: horizon + 1 }, (_, d) => metricsAtDay(state, d));
}

/** Difference between doing nothing and following the plan. @param base do-nothing metrics @param plan plan metrics @returns what the plan prevents */
export function planBenefit(base: DayMetrics, plan: DayMetrics): { readonly stockoutsPrevented: number; readonly unitsSaved: number } {
  return { stockoutsPrevented: Math.max(0, base.stockoutRows - plan.stockoutRows), unitsSaved: Math.max(0, base.expiredUnits - plan.expiredUnits) };
}
