import 'fake-indexeddb/auto';
import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import type { AppDB, Row } from '../../src/db/schema';
import { putMany } from '../../src/repo';
import { pull, push, type Transport } from '../../src/sync/engine';
import { TEST_FARM_ID as F, newDb } from '../helpers/factories';

// ev-38 PR C, integration: the REAL phone code (two phones, each with its own Dexie) against a REAL PostgreSQL with migrations 0001–0044 (apply_ops, pull, RLS as an owner). Runs only when ALONI_PG names a
// database (psql connection from the PG* variables); CI's unit job skips it, and `supabase/tests/ev38_phone_base.sql` covers the payload there. Scenarios D-01..D-03 of supabase/tests/ev38_two_devices.sql, now with
// the phones sending `base`: every change is either on the server afterwards or its phone says «refused», never a silent loss.
const DB = process.env.ALONI_PG; const OWNER = '38e00000-0000-4000-8000-0000000000a1';
const sql = (q: string): string => execFileSync('psql', ['-X', '-q', '-At', '-d', DB!, '-v', 'ON_ERROR_STOP=1'], { input: `set role authenticated; set test.uid = '${OWNER}';\n${q}`, encoding: 'utf8' }).trim();
const pg: Transport = {
  applyOps: async (ops) => JSON.parse(sql(`select apply_ops($j$${JSON.stringify(ops)}$j$::jsonb)`)),
  pull: async (f, c, n) => JSON.parse(sql(`select pull('${f}', $j$${JSON.stringify(c)}$j$::jsonb, ${n})`)),
  rpc: async () => ({ ok: true }),
};
const parcel = (id: string): Row => ({ id, farm_id: F, name: 'North', area_str: '0.5', created_at: '2026-11-10T10:00:00.000Z', updated_at: '2026-11-10T10:00:00.000Z', deleted_at: null });
const server = (id: string): { name: string; area: number; gone: string } => { const [name, area, gone] = sql(`select name, area_str, coalesce(deleted_at::text, '') from parcels where id = '${id}'`).split('|'); return { name: name!, area: Number(area), gone: gone! }; };
const phone = async (): Promise<AppDB> => { const db = await newDb(); await pull(db, pg, F); return db; };
const edit = async (db: AppDB, id: string, over: Record<string, unknown>) => putMany(db, [{ table: 'parcels', row: { ...(await db.parcels.get(id))!, edit_reason: 'edit', ...over } }]);
const status = async (db: AppDB) => (await db.outbox.toArray()).map((o) => o.status);

describe.skipIf(!DB)('ev-38 C against PostgreSQL with 0044: two real phones, one record', () => {
  const setup = async () => {
    sql(`reset role; insert into auth.users(id, email) values ('${OWNER}', 'o38e@example.test') on conflict do nothing; insert into farms(id, name) values ('${F}', 'ev38e') on conflict do nothing; insert into farm_members values ('${F}', '${OWNER}', 'owner') on conflict do nothing;`);
    const id = crypto.randomUUID(); const a0 = await newDb();
    await putMany(a0, [{ table: 'parcels', row: parcel(id), op: 'insert' }]); expect(await push(a0, pg, F)).toEqual({ sent: 1, rejected: 0 });
    return { id, a: await phone(), b: await phone() };
  };
  for (const order of ['A first', 'B first'] as const) {
    it(`D-01 different fields, ${order}: the first change is kept, the second phone is told «refused» (nothing silent)`, async () => {
      const { id, a, b } = await setup();
      await edit(a, id, { name: 'North field' }); await edit(b, id, { area_str: '0.8' });
      const [first, second] = order === 'A first' ? [a, b] : [b, a];
      expect(await push(first, pg, F)).toEqual({ sent: 1, rejected: 0 });
      expect(await push(second, pg, F)).toEqual({ sent: 0, rejected: 1 });
      expect(await status(second)).toContain('rejected'); expect(await status(first)).not.toContain('rejected');
      expect(server(id)).toMatchObject(order === 'A first' ? { name: 'North field', area: 0.5 } : { name: 'North', area: 0.8 });
      await pull(second, pg, F);                                                 // the next round: the second phone shows the truth, and the change can be made again
      await edit(second, id, order === 'A first' ? { area_str: '0.8' } : { name: 'North field' });
      expect(await push(second, pg, F)).toEqual({ sent: 1, rejected: 0 });
      expect(server(id)).toMatchObject({ name: 'North field', area: 0.8 });
    });
  }
  it('D-02 same field: one value wins, the other phone is refused', async () => {
    const { id, a, b } = await setup();
    await edit(a, id, { name: 'South Alpha' }); await edit(b, id, { name: 'South Beta' });
    await push(a, pg, F); await push(b, pg, F);
    expect(server(id).name).toBe('South Alpha'); expect(await status(b)).toContain('rejected');
  });
  it('D-03 a stale phone re-sends the row after another archived it: the archive stays, the stale phone is refused', async () => {
    const { id, a, b } = await setup();
    await edit(a, id, { deleted_at: '2026-12-02T08:30:00Z' }); await edit(b, id, {});
    await push(a, pg, F); await push(b, pg, F);
    expect(server(id).gone).not.toBe(''); expect(await status(b)).toContain('rejected');
  });
  it('one phone, two edits of one row in one round: both accepted (chained base), none refused', async () => {
    const { id, a } = await setup();
    await edit(a, id, { name: 'one' }); await edit(a, id, { name: 'two' });
    expect(await push(a, pg, F)).toEqual({ sent: 2, rejected: 0 }); expect(server(id).name).toBe('two');
  });
  it('a lost answer: the update is on the server but the phone never heard; the next edit of the row is not refused as «changed on another phone» (the phone has no version, sends no base, and gets the real one back)', async () => {
    const { id, a } = await setup();
    await edit(a, id, { name: 'one' });
    const lost: Transport = { ...pg, applyOps: async (ops) => { await pg.applyOps(ops); throw new Error('network lost'); } };
    await expect(push(a, lost, F)).rejects.toThrow('network lost');
    expect(server(id).name).toBe('one');                                        // applied, unheard
    await edit(a, id, { name: 'two' });                                         // queued with the old version
    expect(await push(a, pg, F)).toEqual({ sent: 2, rejected: 0 });            // `one` comes back duplicate, `two` is accepted
    expect(await status(a)).toEqual(['acked', 'acked']); expect(server(id).name).toBe('two');
    await pull(a, pg, F);                                                       // the full pull gives the row its real version: a stale phone is still caught afterwards
    const stale = await phone(); await edit(a, id, { name: 'three' }); await push(a, pg, F);
    await edit(stale, id, { name: 'four' }); await push(stale, pg, F);
    expect(server(id).name).toBe('three'); expect(await status(stale)).toContain('rejected');
  });
});
