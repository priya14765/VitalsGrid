import { STOCKOUT_CRITICAL_DAYS } from '../constants/clinicalRules';
import type { InventoryRow, RiskTier, SimulationParams } from '../types/domain';
import { isExpiryTrap } from './expiryEngine';
import { effectiveBurn, runwayDays, totalStock } from './forecastEngine';

/** Classifies one inventory row. @param row stock of one medicine at one facility @param params simulation parameters @returns CRITICAL, EXPIRING, SURPLUS (over 45 days of cover) or OPTIMAL */
export function riskTier(row: InventoryRow, params: SimulationParams): RiskTier {
  const burn = effectiveBurn(row.dailyBurn, params.demandSurgePercent);
  const days = runwayDays(totalStock(row.batches), burn);
  if (days <= STOCKOUT_CRITICAL_DAYS) return 'CRITICAL';
  if (isExpiryTrap(row.batches, burn)) return 'EXPIRING';
  return days > 45 ? 'SURPLUS' : 'OPTIMAL';
}
