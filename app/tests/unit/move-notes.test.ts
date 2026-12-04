import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { moveLocalNotes } from '../../src/owner-records/move-notes';
import { putMany, putLocal } from '../../src/repo';
import { newDb } from '../helpers/factories';

const F = '33333333-3333-4333-8333-333333333333'; const KEY = `tomorrow_notes:${F}`; const NOW = '2026-12-04T08:00:00.000Z';
const A = { id: 'a1', day: '2026-12-05', text: 'A' }; const B = { id: 'b1', day: '2026-12-06', text: 'B' };
const ids = async (db: Awaited<ReturnType<typeof newDb>>) => (await db.day_notes.toArray()).map((r) => r.id).sort();
const queued = async (db: Awaited<ReturnType<typeof newDb>>) => (await db.outbox.toArray()).filter((o) => o.table === 'day_notes').length;

describe('hata-143j: the first move of the phone notes to the server', () => {
  it('moves every note once in one transaction and removes the phone copy', async () => {
    const db = await newDb(); await putLocal(db, KEY, [A, B]);
    await moveLocalNotes(db, F, KEY, [A, B], NOW);
    expect(await ids(db)).toEqual(['a1', 'b1']); expect(await queued(db)).toBe(2);
    expect(await db.settings.get(KEY)).toBeUndefined();
  });
  it('all or nothing: a refusal on the second note leaves NO note moved and the phone copy in place; the rerun moves each once', async () => {
    const db = await newDb(); await putLocal(db, KEY, [A, B]);
    const refuse = (_k: unknown, obj: { text?: string }) => { if (obj.text === 'B') throw new Error('refused'); };
    db.day_notes.hook('creating', refuse as never);
    await expect(moveLocalNotes(db, F, KEY, [A, B], NOW)).rejects.toThrow();
    db.day_notes.hook('creating').unsubscribe(refuse as never);
    expect(await ids(db)).toEqual([]); expect(await queued(db)).toBe(0); expect(await db.settings.get(KEY)).toBeDefined();
    await moveLocalNotes(db, F, KEY, [A, B], NOW);
    expect(await ids(db)).toEqual(['a1', 'b1']); expect(await queued(db)).toBe(2);
    expect(await db.settings.get(KEY)).toBeUndefined();
  });
  it('idempotent: a note already on the server is skipped (no ConstraintError, no duplicate, no second outbox entry) and the phone copy still goes', async () => {
    const db = await newDb(); await putLocal(db, KEY, [A, B]);
    await putMany(db, [{ table: 'day_notes', row: { id: 'a1', farm_id: F, for_day: A.day, text: 'A', status: 'open', created_at: NOW, updated_at: NOW, deleted_at: null }, op: 'insert' }]);
    await moveLocalNotes(db, F, KEY, [A, B], NOW);
    expect(await ids(db)).toEqual(['a1', 'b1']); expect(await queued(db)).toBe(2);
    await moveLocalNotes(db, F, KEY, [A, B], NOW);                       // a second run changes nothing
    expect(await ids(db)).toEqual(['a1', 'b1']); expect(await queued(db)).toBe(2);
  });
  it('a note the builder rejects is neither moved nor dropped: the phone copy stays', async () => {
    const db = await newDb(); await putLocal(db, KEY, [A, { id: 'x', day: 'not-a-day', text: 'X' }]);
    await moveLocalNotes(db, F, KEY, [A, { id: 'x', day: 'not-a-day', text: 'X' }], NOW);
    expect(await ids(db)).toEqual(['a1']); expect(await db.settings.get(KEY)).toBeDefined();
  });
});
