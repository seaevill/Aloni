import type { AppDB, Row } from '../db/schema';
import { archived, restored } from '../parcels/parcel';
import { delLocal, put, putLocal, refreshPending } from '../repo';
import { scrubWorkerCardOps } from '../repo/sync-apply';

// A worker leaves the roster: what the owner typed on the worker's card (surname, phone) is erased, as the privacy notice promises («other data is deleted when the working relationship ends»).
// Kept on purpose: the worker's NAME on the archived roster row, because the spray and harvest records keep pointing at it for at least 3 years (they are append-only and never touched here).
// The erased values are handed back so the 5-second undo can restore them; they live only in the memory of that undo.
interface LocalCard { surname?: string; phone?: string }
export interface ErasedCard { farm: string; workerId: string; local: { value: unknown } | undefined; rows: Row[] }

const localKey = (farm: string, workerId: string): string => `worker_card:${farm}:${workerId}`;

export async function eraseWorkerCard(db: AppDB, farm: string, workerId: string, nowIso: string): Promise<ErasedCard> {
  const key = localKey(farm, workerId);
  const stored = await db.settings.get(key);
  if (stored) await delLocal(db, key);
  const live = (await db.worker_cards.where('worker_id').equals(workerId).toArray()).filter((c) => c.farm_id === farm && !c.deleted_at);
  for (const c of live) await put(db, 'worker_cards', { ...c, surname: null, phone: null, deleted_at: nowIso, updated_at: nowIso });
  await scrubWorkerCardOps(db, farm, workerId);   // older queued payloads of this card (waiting, refused) lose the values too (ev-51)
  return { farm, workerId, local: stored ? { value: stored.value as LocalCard } : undefined, rows: live };
}

/** The undo: the values come back exactly as they were. */
export async function restoreWorkerCard(db: AppDB, erased: ErasedCard, nowIso: string): Promise<void> {
  if (erased.local) await putLocal(db, localKey(erased.farm, erased.workerId), erased.local.value);
  for (const c of erased.rows) await put(db, 'worker_cards', { ...c, updated_at: nowIso });
}

// hata-143g: the roster row and the card are ONE change. Only Dexie work runs inside the transaction (every table the path touches is declared: the roster, the cards, the settings key, the outbox), so a refused write
// on either side leaves BOTH as they were (no archived worker with a surname and phone left behind, no local key deleted by a failed attempt that the Undo then cannot bring back).
const SCOPE = (db: AppDB) => [db.workers, db.worker_cards, db.settings, db.outbox];

/** Archives the worker AND erases the card, together or not at all. Returns what the 5-second undo needs. */
export async function archiveWorker(db: AppDB, worker: Row, nowIso: string): Promise<ErasedCard> {
  try {
    return await db.transaction('rw', SCOPE(db), async () => {
      await put(db, 'workers', archived(worker, nowIso));
      return eraseWorkerCard(db, String(worker.farm_id), String(worker.id), nowIso);
    });
  } finally { await refreshPending(db); }   // put() refreshed the pending count inside the transaction; after a rollback it is read again
}

/** The undo of archiveWorker: the roster row and the card values come back together. */
export async function unarchiveWorker(db: AppDB, worker: Row, erased: ErasedCard, nowIso: string): Promise<void> {
  try {
    await db.transaction('rw', SCOPE(db), async () => {
      await put(db, 'workers', restored(worker, nowIso));
      await restoreWorkerCard(db, erased, nowIso);
    });
  } finally { await refreshPending(db); }
}
