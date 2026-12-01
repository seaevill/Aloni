import type { AppDB } from '../db/schema';
import { putLocal } from '../repo';

// Where a harvest went (store / direct dispatch) and, for a direct dispatch, the receiver's optional name and phone. The server column comes with 0036 (and the owner-only receiver table with 0037); a push that names a column the server
// does not have is REFUSED, so until then the answer lives in this phone's settings, keyed by the harvest id, and is NEVER put on the synced row. Receiver name and phone: owner only; the worker path neither asks for nor stores them (hata-68).
export type Destination = 'store' | 'dispatch';
export interface DestinationRecord { d: Destination; name?: string; phone?: string }
const key = (farm: string): string => `harvest_dest:${farm}`;

export async function loadDestinations(db: AppDB, farm: string): Promise<Record<string, DestinationRecord>> {
  const v = (await db.settings.get(key(farm)))?.value as Record<string, DestinationRecord> | undefined;
  return v ?? {};
}

/** What is written to the phone. The receiver's name and phone are the OWNER's: a worker's save keeps only the choice (store / direct), whatever was passed in (hata-68). */
export function destinationRecord(rec: DestinationRecord, worker: boolean): DestinationRecord {
  const clean: DestinationRecord = { d: rec.d };
  if (worker || rec.d !== 'dispatch') return clean;
  if (rec.name !== undefined && rec.name.trim() !== '') clean.name = rec.name.trim();
  if (rec.phone !== undefined && rec.phone.trim() !== '') clean.phone = rec.phone.trim();
  return clean;
}

export async function saveDestination(db: AppDB, farm: string, harvestId: string, rec: DestinationRecord, worker = false): Promise<void> {
  const all = await loadDestinations(db, farm);
  await putLocal(db, key(farm), { ...all, [harvestId]: destinationRecord(rec, worker) });
}
