import type { AppState, Batch, Facility, InventoryRow, Medicine } from '../types/domain';

const MEDS: readonly (readonly [string, boolean, number, number])[] = [
  ['Insulin Glargine', true, 42, 3], ['Amoxicillin 500mg', false, 0.6, 14], ['Oxytocin', true, 18, 2], ['Ceftriaxone', false, 3.2, 9],
  ['Salbutamol', false, 2.4, 8], ['Paracetamol IV', false, 1.1, 12], ['Heparin', false, 6, 5], ['Adrenaline', false, 9, 3],
  ['Morphine', false, 12, 2], ['ORS Sachets', false, 0.3, 20], ['Metformin', false, 0.2, 16], ['Atorvastatin', false, 0.4, 10],
  ['Rabies Vaccine', true, 28, 2], ['Tetanus Toxoid', true, 5, 4], ['Dexamethasone', false, 1.8, 6], ['Ondansetron', false, 1.4, 7],
  ['Furosemide', false, 0.9, 6], ['Hydrocortisone', false, 2.6, 4], ['Omeprazole', false, 0.5, 11], ['Azithromycin', false, 1.9, 9],
  ['Diazepam', false, 2, 3], ['Lidocaine', false, 1.2, 5], ['Gentamicin', false, 1.6, 6], ['Antivenom', true, 95, 1],
];
const BRANDS = ['VitalsGrid'];
const SITES: readonly (readonly [string, number, number, boolean])[] = [['Riverside General', 110, 200, true], ['Northgate Clinic', 320, 90, true], ['Harbor Medical', 500, 225, true], ['Hillcrest District', 430, 50, false]];
type Override = { readonly burn: number; readonly lots: readonly (readonly [number, number])[] };

/** Seeded PRNG. @param seed integer seed @returns function giving numbers in [0,1) */
export function mulberry32(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function overrides(order: readonly number[], seed: number): Readonly<Record<string, Override>> {
  const [a = 0, b = 1, c = 2] = order;
  const variant = ((seed - 1) % 5 + 5) % 5;
  const urgentStock = [5, 8, 6, 7, 4] as const;
  const secondaryStock = [7, 10, 8, 6, 9] as const;
  const tertiaryStock = [10, 12, 9, 13, 11] as const;
  const id = (i: number): string => `M${String(i + 1).padStart(2, '0')}`;
  return {
    [`${id(a)}|F1`]: { burn: 1.25, lots: [[urgentStock[variant] ?? 5, 200]] }, [`${id(a)}|F2`]: { burn: 1.5, lots: [[60, 22], [40, 150]] },
    [`${id(b)}|F4`]: { burn: 2, lots: [[secondaryStock[variant] ?? 7, 90]] }, [`${id(b)}|F3`]: { burn: 1.5, lots: [[70, 160]] },
    [`${id(c)}|F3`]: { burn: 2, lots: [[tertiaryStock[variant] ?? 10, 90]] }, [`${id(c)}|F2`]: { burn: 1.5, lots: [[60, 170]] },
  };
}

/** Deterministic scenario with guaranteed stockout and expiry traps. @param seed integer seed @returns a full AppState */
export function createProceduralScenario(seed: number): AppState {
  const rnd = mulberry32(seed);
  const order = Array.from({ length: MEDS.length }, (_, i) => i).sort(() => rnd() - 0.5);
  const ov = overrides(order, seed);
  const facilities: Facility[] = SITES.map(([name, x, y, fleet], i) => ({ id: `F${i + 1}`, name, x, y, hasColdChainFleet: fleet }));
  const medicines: Medicine[] = MEDS.map(([name, cold, cost], i) => ({ id: `M${String(i + 1).padStart(2, '0')}`, name, requiresColdChain: cold, unitCost: cost, supplierLeadTimeDays: 2 + Math.floor(rnd() * 4) }));
  const inventory: InventoryRow[] = medicines.flatMap((m, i) => facilities.map((f): InventoryRow => {
    const o = ov[`${m.id}|${f.id}`];
    const burn = o?.burn ?? Math.round((MEDS[i]?.[3] ?? 1) * (0.7 + rnd() * 0.6) * 100) / 100;
    const lots = o?.lots ?? [[Math.round(burn * (6 + rnd() * 14)), 35 + Math.floor(rnd() * 80)], [Math.round(burn * (12 + rnd() * 30)), 150 + Math.floor(rnd() * 200)]];
    const batches: Batch[] = lots.map(([quantity, daysUntilExpiry], k) => ({ id: `B${m.id}${f.id}-${k + 1}`, quantity, daysUntilExpiry }));
    return { medicineId: m.id, facilityId: f.id, dailyBurn: burn, batches };
  }));
  const brand = BRANDS[Math.floor(rnd() * BRANDS.length)] ?? 'VitalsGrid';
  return { mode: 'AUTO_GENERATED', seed, brand, tagline: 'Predict • Plan • Prevent', facilities, medicines, inventory,
    params: { demandSurgePercent: 0, leadTimeDelayDays: 0 }, transfers: [], orders: [], incoming: {}, audit: [], toast: '' };
}
