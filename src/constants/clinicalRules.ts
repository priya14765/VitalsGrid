/** Days of runway at or below which a row is a critical stockout risk. */
export const STOCKOUT_CRITICAL_DAYS = 7;
/** Days to expiry at or below which a batch is flagged. */
export const EXPIRY_WARNING_DAYS = 30;
/** Cover a donor must keep after a transfer. */
export const DONOR_SAFETY_BUFFER_DAYS = 14;
/** Cover a transfer should give the recipient. */
export const TARGET_REPLENISHMENT_DAYS = 21;
/** Maximum allowed transit time. */
export const MAX_TRANSIT_HOURS = 4;
/** localStorage key for the persisted workspace. */
export const STORAGE_KEY = 'doseguard.workspace.v1';
