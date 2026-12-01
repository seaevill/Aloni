import type { AppDB } from '../db/schema';

// The tables a farmer fills by hand; any live row in one of them is work that exists only on this phone until a backup or the server has it.
const TABLES = ['parcels', 'plantings', 'job_spray', 'job_harvest', 'stock_lots', 'customers'] as const;

/** true when the real farm has at least one live (not deleted) record of its own. */
export async function hasRealRecords(db: AppDB, farmId: string): Promise<boolean> {
  for (const name of TABLES) {
    if (await db[name].where('farm_id').equals(farmId).filter((r) => !r.deleted_at).count() > 0) return true;
  }
  return false;
}
