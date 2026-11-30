import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { put, refreshPending, syncMarks } from '../../src/repo';
import type { Transport } from '../../src/sync/engine';
import { createRunner } from '../../src/sync/run';
import { TEST_FARM_ID as F, newDb } from '../helpers/factories';

// hata-7 (meeting 2026-11-30, R3): a photo taken AFTER go-live must go up in the normal rounds, and its record says «sent» only once the bytes are in Storage.
const tr = (): Transport => ({ applyOps: async (ops: readonly Record<string, unknown>[]) => ops.map((o) => ({ op_id: String(o.op_id), status: 'applied' as const })), pull: async () => ({ rows: [], more: false, reset: false, cursor: null }) }) as unknown as Transport;
const photo = (id: string) => ({ id, farm_id: F, sha256: id, mime: 'image/jpeg', width: 4, height: 3, bytes: 2, created_at: '2026-12-01T10:00:00Z', data: new Uint8Array([1, 2]).buffer });
const deps = (db: Awaited<ReturnType<typeof newDb>>, media?: (m: { id: string }) => Promise<void>) => ({ db, transport: async () => tr(), farm: () => F, online: () => true, changed: () => undefined, ...(media ? { media: media as never } : {}) });

describe('hata-7: photos in the normal sync round', () => {
  it('R3: a round uploads the bytes of a photo taken after go-live, and the mark turns «sent» only then', async () => {
    const db = await newDb(); const sent: string[] = [];
    await put(db, 'media', photo('m1'), 'insert');
    const run = createRunner(deps(db, async (m) => { sent.push(m.id); }));
    expect(await run.tick()).toBe('ok');
    await refreshPending(db);
    expect(sent).toEqual(['m1']);
    expect((await db.settings.get('media_up:m1'))?.value).toBe(true);
    expect(syncMarks.value.get('m1')).toBe('sent');
  });

  it('escape attempt: the op is accepted but the bytes are not up yet -> the mark stays «phone», never «sent»', async () => {
    const db = await newDb();
    await put(db, 'media', photo('m2'), 'insert');
    const run = createRunner(deps(db, async () => { throw new Error('storage down'); }));
    expect(await run.tick()).toBe('failed');
    await refreshPending(db);
    expect((await db.outbox.toArray())[0]?.status).toBe('acked');
    expect(syncMarks.value.get('m2')).toBe('phone');
    expect((await db.settings.get('media_up:m2'))?.value).toBeUndefined();
  });

  it('a failed upload is a failed round (error shown) and the next round sends it again, exactly once', async () => {
    const db = await newDb(); let fail = true; const sent: string[] = [];
    await put(db, 'media', photo('m3'), 'insert');
    const run = createRunner(deps(db, async (m) => { if (fail) throw new Error('offline'); sent.push(m.id); }));
    expect(await run.tick()).toBe('failed');
    fail = false;
    expect(await run.tick()).toBe('ok');
    expect(await run.tick()).toBe('ok');
    expect(sent).toEqual(['m3']);
    await refreshPending(db);
    expect(syncMarks.value.get('m3')).toBe('sent');
  });

  it('without an uploader (not wired) the round works as before', async () => {
    const db = await newDb();
    await put(db, 'media', photo('m4'), 'insert');
    expect(await createRunner(deps(db)).tick()).toBe('ok');
  });
});
