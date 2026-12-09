import type { Batch } from '../types/domain';
import { EXPIRY_WARNING_DAYS } from '../constants/clinicalRules';

/** Unused units of one lot. */
export interface BatchWastage { readonly batchId: string; readonly unconsumed: number }

/** FEFO depletion simulation. @param batches lots @param burn units/day @returns unconsumed units per lot, earliest expiry first */
export function simulateFefo(batches: readonly Batch[], burn: number): readonly BatchWastage[] {
  let clock = 0;
  return [...batches].sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry).map((b) => {
    const window = Math.max(0, b.daysUntilExpiry - clock);
    const consumed = Math.min(b.quantity, Math.floor(window * burn));
    clock += consumed / Math.max(burn, 0.01);
    return { batchId: b.id, unconsumed: b.quantity - consumed };
  });
}

/** Total units expected to expire unused. @param batches lots @param burn units/day @returns units */
export function totalWastage(batches: readonly Batch[], burn: number): number {
  return simulateFefo(batches, burn).reduce((s, w) => s + w.unconsumed, 0);
}

/** Flags a silent expiry trap. @param batches lots @param burn units/day @returns true if a lot is near expiry or will be wasted */
export function isExpiryTrap(batches: readonly Batch[], burn: number): boolean {
  return totalWastage(batches, burn) > 0 || batches.some((b) => b.daysUntilExpiry <= EXPIRY_WARNING_DAYS);
}
