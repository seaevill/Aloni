import type { AppDB } from '../db/schema';
import { delLocal, putMany, type Write } from '../repo';
import { buildDayNote } from './records';

export interface PhoneNote { id: string; day: string; text: string }

/**
 * hata-143j: the first time the notes live on the server, the notes typed on this phone move up ONCE. It is all or nothing: every note not yet on the server goes in ONE transaction (a refusal part-way writes none of them),
 * and a note whose id is already there is skipped (a rerun after a half-finished move never hits a ConstraintError and never writes a note twice). The phone copy is removed only after the notes are on the server.
 * A note the builder rejects is not moved and not dropped: the phone copy stays.
 */
export async function moveLocalNotes(db: AppDB, farm: string, key: string, local: readonly PhoneNote[], nowIso: string): Promise<void> {
  const there = new Set((await db.day_notes.bulkGet(local.map((n) => n.id))).filter((r) => r !== undefined).map((r) => String(r!.id)));
  const writes: Write[] = []; let all = true;
  for (const n of local) {
    if (there.has(n.id)) continue;
    const r = buildDayNote({ day: n.day, text: n.text }, farm, nowIso, n.id);
    if (r.ok) writes.push({ table: 'day_notes', row: r.row, op: 'insert' }); else all = false;
  }
  if (writes.length > 0) await putMany(db, writes);
  if (all) await delLocal(db, key);
}
