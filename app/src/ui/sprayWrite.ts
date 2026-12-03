import type { AppDB } from '../db/schema';
import { putMany } from '../repo';
import type { SprayResult } from '../spray/spray';

/**
 * hata-115 (safety rule 4): the spray record is written ONLY while the farm it was opened for is still the active one. A form that outlived a farm switch (the «Αναίρεση» of the Demo removal) would otherwise store a
 * real-farm spray under the Demo farm, which is never synced and goes with the Demo: a regulatory record lost while the form closes as if it had saved. Returns false, having written nothing, when the farm changed.
 */
export async function writeSpray(db: AppDB, rec: Extract<SprayResult, { ok: true }>, openedFor: string, activeNow: string): Promise<boolean> {
  if (activeNow !== openedFor) return false;
  await putMany(db, [
    { table: 'jobs', row: rec.job, op: 'insert' }, ...rec.jobPlantings.map((row) => ({ table: 'job_plantings', row, op: 'insert' as const })),
    { table: 'job_spray', row: rec.spray, op: 'insert' }, ...(rec.movement ? [{ table: 'stock_movements', row: rec.movement, op: 'insert' as const }] : []),
  ]);
  return true;
}
