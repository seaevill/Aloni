import 'fake-indexeddb/auto';
import { describe, expect, it, vi } from 'vitest';
import { DEMO_FARM_ID } from '../../src/config';
import { AppDB, FARM_TABLES, type Row } from '../../src/db/schema';
import { sha256Hex } from '../../src/db/sha256';
import { put, putSetting } from '../../src/repo';
import { BackupError, makeBackup, parseBackup, restoreBackup, type Backup } from '../../src/repo/backup';
import { TEST_FARM_ID as F, newDb } from '../helpers/factories';

// ev-56 (second audit A04, D-07): backup export -> confirmation -> synthetic restore, and a corrupt or incomplete file. SYNTHETIC data only (fictional farm, fictional names).
// The guarantee under test: a restore gives back EVERY record exactly as it was, and a file that cannot be trusted is refused WITHOUT changing one byte of what the phone already holds.
const text = async (db: AppDB): Promise<string> => JSON.stringify(await makeBackup(db, { id: F, name: 'Fictional farm' }, 'ev-56'));
const row = (table: string): Row => ({ id: `${table}-1`, farm_id: F, name: `synthetic ${table}`, created_at: '2026-12-01T08:00:00.000Z', updated_at: '2026-12-01T08:00:00.000Z' });

/** Everything on the phone, in a form two states can be compared with: every table (the queue, the settings and the photos' bytes included). Only the phone's own identity (device and actor id, made on first use) is left out: it is not data. */
async function snapshot(db: AppDB): Promise<Record<string, unknown>> {
  const out: Record<string, unknown> = {};
  for (const t of db.tables) {
    const rows = (await t.toArray()).filter((r) => !(t.name === 'settings' && ['device_id', 'actor_id'].includes(String((r as { key?: unknown }).key)))).map((r) => JSON.parse(JSON.stringify(r, (_k, v: unknown) => (v instanceof ArrayBuffer ? `bytes:${new Uint8Array(v).join(',')}` : v))) as unknown);
    out[t.name] = rows.map((r) => JSON.stringify(r)).sort();
  }
  return out;
}
/** A farm with one synthetic record in EVERY farm table, a setting and two photos. */
async function syntheticFarm(): Promise<AppDB> {
  const db = await newDb();
  for (const t of FARM_TABLES) await put(db, t, row(t), 'insert');
  await putSetting(db, F, 'controller', { name: 'Fictional Person' });
  for (const [id, bytes] of [['ph1', 'first photo bytes'], ['ph2', 'second photo bytes']] as const) {
    const blob = new Blob([bytes], { type: 'image/jpeg' });
    await put(db, 'media', { id, farm_id: F, sha256: await sha256Hex(blob), mime: 'image/jpeg', data: await blob.arrayBuffer(), width: 4, height: 3, bytes: blob.size, created_at: '2026-12-01T08:00:00.000Z' }, 'insert');
  }
  return db;
}

describe('D-07 export -> restore on an empty phone', () => {
  it('every table of the farm, the settings and both photos come back row for row, byte for byte; the same file again changes nothing and queues nothing', async () => {
    const a = await syntheticFarm();
    const file = await text(a);
    const b = await newDb();
    const r = await restoreBackup(b, parseBackup(file), 'empty-phone-farm');
    expect(r).toMatchObject({ farmId: F, skipped: [], updated: 0, same: 0 });
    expect(r.added).toBe(FARM_TABLES.length);
    for (const t of FARM_TABLES) expect(await b.table(t).toArray(), t).toEqual(await a.table(t).toArray());
    expect(await b.settings.get('controller')).toEqual(await a.settings.get('controller'));
    const [pa, pb] = [await a.media.orderBy('id').toArray(), await b.media.orderBy('id').toArray()];
    expect(pb.map((m) => m.sha256)).toEqual(pa.map((m) => m.sha256));
    for (const m of pb) expect(await sha256Hex(new Blob([m.data]))).toBe(m.sha256);   // the stored bytes still hash to the recorded value
    const queued = await b.outbox.count();
    const before = await snapshot(b);
    expect(await restoreBackup(b, parseBackup(file), F)).toMatchObject({ rows: 0, same: FARM_TABLES.length, skipped: [] });
    expect(await b.outbox.count()).toBe(queued);                       // nothing queued twice
    expect(await snapshot(b)).toEqual(before);                         // and nothing changed
  });

  it('no table of the farm is forgotten by the export: every table with a farm_id is either listed in the backup, or is the photos, the queue, the weather or the farm list', async () => {
    const db = await newDb();
    const known = new Set<string>([...FARM_TABLES, 'media', 'outbox', 'weather']);
    const withFarm = db.tables.filter((t) => t.schema.idxByName.farm_id !== undefined).map((t) => t.name);
    expect(withFarm.filter((n) => !known.has(n))).toEqual([]);
    const b = await makeBackup(await syntheticFarm(), { id: F, name: 'x' }, 'ev-56');
    expect(Object.keys(b.tables).sort()).toEqual([...FARM_TABLES].sort());
    for (const t of FARM_TABLES) expect(b.tables[t], t).toHaveLength(1);
  });

});

describe('D-07 a corrupt or incomplete file is refused and the phone is not touched', () => {
  const holdsOwn = async (): Promise<AppDB> => { const db = await newDb(); await put(db, 'parcels', { id: 'own-1', farm_id: F, name: 'already here', area_str: '1' }); await putSetting(db, F, 'controller', { name: 'Own' }); return db; };
  const good = async (): Promise<Backup> => parseBackup(await text(await syntheticFarm()));

  it('a file cut off half-way (a download that stopped) and an empty file: refused as «not a backup», nothing changed', async () => {
    const db = await holdsOwn(); const before = await snapshot(db);
    const whole = await text(await syntheticFarm());
    for (const broken of [whole.slice(0, Math.floor(whole.length / 2)), whole.slice(0, -1), '']) {
      expect(() => parseBackup(broken)).toThrow(expect.objectContaining({ code: 'format' }));
    }
    expect(await snapshot(db)).toEqual(before);
  });

  it.each([
    ['the list of tables is missing', (b: Backup) => { const { tables: _t, ...rest } = b; return rest; }],
    ['the list of photos is missing', (b: Backup) => { const { media: _m, ...rest } = b; return rest; }],
    ['the list of settings is missing', (b: Backup) => { const { settings: _s, ...rest } = b; return rest; }],
    ['the farm is missing', (b: Backup) => { const { farm: _f, ...rest } = b; return rest; }],
    ['a record without an id', (b: Backup) => ({ ...b, tables: { ...b.tables, parcels: [{ farm_id: F, name: 'no id' }] } })],
    ['a record that belongs to another farm than the file says', (b: Backup) => ({ ...b, tables: { ...b.tables, parcels: [{ id: 'x', farm_id: '22222222-2222-4222-8222-222222222222', name: 'x' }] } })],
    ['a table that is not a list', (b: Backup) => ({ ...b, tables: { ...b.tables, parcels: 'not a list' } })],
  ])('incomplete file (%s): parseBackup refuses, so nothing can reach the database', async (_what, damage) => {
    const db = await holdsOwn(); const before = await snapshot(db);
    const damaged = JSON.stringify(damage(await good()));
    expect(() => parseBackup(damaged)).toThrow();
    expect(await snapshot(db)).toEqual(before);
  });

  it('a file that passes the format check but fails INSIDE the restore (a table this app does not have) is rolled back whole: the good records before it are not kept, the farm is not switched, nothing is queued', async () => {
    const db = await newDb();                                           // an empty phone: this is the case where the farm id would be adopted
    await db.farms.put({ id: 'local-farm', name: 'Aloni', is_demo: false });
    const before = await snapshot(db);
    const b = await good();
    const withUnknown = parseBackup(JSON.stringify({ ...b, tables: { parcels: b.tables.parcels, not_a_table: [{ id: 'z', farm_id: F }] } }));
    await expect(restoreBackup(db, withUnknown, 'local-farm')).rejects.toThrow();
    expect(await db.parcels.count()).toBe(0);
    expect(await db.outbox.count()).toBe(0);
    expect((await db.farms.toArray()).map((f) => f.id)).toEqual(['local-farm']);
    expect(await snapshot(db)).toEqual(before);
  });

  it('a damaged photo (one byte changed) refuses the WHOLE restore even when the records are fine; a phone that already has data keeps exactly what it had', async () => {
    const a = await syntheticFarm();
    const file = JSON.parse(await text(a)) as Backup;
    const ph = file.media[0]!; const flipped = ph.data_base64.startsWith('A') ? `B${ph.data_base64.slice(1)}` : `A${ph.data_base64.slice(1)}`;
    const tampered = parseBackup(JSON.stringify({ ...file, media: [{ ...ph, data_base64: flipped }, ...file.media.slice(1)] }));
    const own = await newDb(); await put(own, 'parcels', { id: 'own-1', farm_id: F, name: 'already here', area_str: '1' });
    const before = await snapshot(own);
    await expect(restoreBackup(own, tampered, F)).rejects.toMatchObject({ code: 'sha256' });
    expect(await snapshot(own)).toEqual(before);
    const empty = await newDb(); const emptyBefore = await snapshot(empty);
    await expect(restoreBackup(empty, tampered, 'empty-phone-farm')).rejects.toBeInstanceOf(BackupError);
    expect(await snapshot(empty)).toEqual(emptyBefore);
  });

  it('a photo whose bytes are missing or not valid base64 refuses the restore and writes nothing', async () => {
    const file = JSON.parse(await text(await syntheticFarm())) as Backup;
    for (const data_base64 of ['***not base64***', undefined as unknown as string]) {
      const db = await newDb(); const before = await snapshot(db);
      const damaged = parseBackup(JSON.stringify({ ...file, media: [{ ...file.media[0]!, data_base64 }, ...file.media.slice(1)] }));
      await expect(restoreBackup(db, damaged, 'empty-phone-farm')).rejects.toThrow();
      expect(await snapshot(db)).toEqual(before);
    }
  });

  it('a file of another farm is refused on a phone that holds records (nothing is merged), and the refusal leaves that phone byte for byte as it was', async () => {
    const file = parseBackup((await text(await syntheticFarm())).replaceAll(F, '22222222-2222-4222-8222-222222222222'));   // the same synthetic farm, under another farm id
    const db = await holdsOwn();
    const before = await snapshot(db);
    await expect(restoreBackup(db, file, F)).rejects.toMatchObject({ code: 'conflict' });
    expect(await snapshot(db)).toEqual(before);
  });

});

describe('D-07 the backup counts only after the owner confirms (the existing explicit confirmation is kept)', () => {
  it('a save sheet that fails, or a second export nobody confirmed, never moves the time of the last CONFIRMED backup', async () => {
    vi.resetModules();
    let failNext = false; const saved: string[] = [];
    vi.doMock('../../src/backup/download', () => ({ downloadText: (name: string) => { if (failNext) throw new Error('save sheet failed'); saved.push(name); } }));
    const { db, lastBackupAt } = await import('../../src/db');
    const { confirmBackupSaved, exportBackupNow } = await import('../../src/backup/export');
    await db.settings.delete('last_backup_at'); lastBackupAt.value = undefined;
    const first = await exportBackupNow();
    await confirmBackupSaved(first);
    expect(lastBackupAt.value).toBe(first.at);
    failNext = true;
    await expect(exportBackupNow()).rejects.toThrow('save sheet failed');
    failNext = false;
    await new Promise((r) => setTimeout(r, 5));
    await exportBackupNow();                                            // handed to the phone, never confirmed
    expect(lastBackupAt.value).toBe(first.at);
    expect((await db.settings.get('last_backup_at'))?.value).toBe(first.at);
    expect(saved).toHaveLength(2);
    vi.doUnmock('../../src/backup/download');
  });
});
