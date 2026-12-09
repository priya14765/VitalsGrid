import type { Batch } from '../types/domain';

/** Surge-adjusted burn. @param base units/day @param surgePercent -20..150 @returns units/day, never negative or NaN */
export function effectiveBurn(base: number, surgePercent: number): number {
  const v = base * (1 + surgePercent / 100);
  return Number.isFinite(v) ? Math.max(0, v) : 0;
}

/** Sum of lot quantities. @param batches lots @returns total units */
export function totalStock(batches: readonly Batch[]): number {
  return batches.reduce((s, b) => s + b.quantity, 0);
}

/** Days of cover. @param stock units @param burn units/day @returns days, 999 when burn is about zero */
export function runwayDays(stock: number, burn: number): number {
  if (!(burn > 0.001)) return 999;
  const d = stock / burn;
  return Number.isFinite(d) ? Math.round(d * 10) / 10 : 999;
}

/** Projected stock curve. @param stock units @param burn units/day @param points day offsets @returns units at each point */
export function depletionTrajectory(stock: number, burn: number, points: readonly number[] = [0, 3, 7, 14]): readonly number[] {
  return points.map((t) => Math.max(0, Math.round(stock - burn * t)));
}

/** Weighted moving average, newest weighted most. @param history daily consumption oldest first @returns units/day */
export function weightedMovingAverage(history: readonly number[]): number {
  const n = history.length;
  if (n === 0) return 0;
  const num = history.reduce((s, v, i) => s + v * (i + 1), 0);
  return num / ((n * (n + 1)) / 2);
}
