import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { loadOuts, markLoaded, outKey, undoLoaded } from '../../src/stock/store-out';
import { TEST_FARM_ID as F, newDb } from '../helpers/factories';

// op-3b (finding A4): two «Φορτώθηκε» taps that overlap used to read the same stored marks and write back one each, so one mark was lost and the store number was overstated. Fictional data only.
const D = '2026-12-11';
const rec = (client: string, crates: number) => ({ day: D, client, slug: 'spinach', crates, at: client });
const keys = async (db: Awaited<ReturnType<typeof newDb>>) => Object.keys(await loadOuts(db, F)).sort();
const K = (client: string) => outKey(D, client, 'spinach');

describe('store-out: overlapping taps all stay (one transaction per change)', () => {
  it('two marks at the same moment are both kept', async () => {
    const db = await newDb();
    await Promise.all([markLoaded(db, F, rec('c1', 4)), markLoaded(db, F, rec('c2', 6))]);
    expect(await keys(db)).toEqual([K('c1'), K('c2')]);
  });
  it('three marks at the same moment are all kept', async () => {
    const db = await newDb();
    await Promise.all([markLoaded(db, F, rec('c1', 1)), markLoaded(db, F, rec('c2', 2)), markLoaded(db, F, rec('c3', 3))]);
    expect(await keys(db)).toEqual([K('c1'), K('c2'), K('c3')]);
  });
  it('two undos at the same moment both take effect, a third mark stays', async () => {
    const db = await newDb();
    for (const c of ['c1', 'c2', 'c3']) await markLoaded(db, F, rec(c, 2));
    await Promise.all([undoLoaded(db, F, D, 'c1', 'spinach'), undoLoaded(db, F, D, 'c2', 'spinach')]);
    expect(await keys(db)).toEqual([K('c3')]);
  });
  it('a mark and an undo at the same moment: the undo removes only its own mark, the new mark stays', async () => {
    const db = await newDb();
    await markLoaded(db, F, rec('c1', 4));
    await Promise.all([markLoaded(db, F, rec('c2', 6)), undoLoaded(db, F, D, 'c1', 'spinach')]);
    expect(await keys(db)).toEqual([K('c2')]);
  });
  it('sequential taps still work and the same customer twice stays one mark', async () => {
    const db = await newDb();
    await markLoaded(db, F, rec('c1', 4));
    await markLoaded(db, F, rec('c1', 4));
    await markLoaded(db, F, rec('c2', 6));
    expect(await keys(db)).toEqual([K('c1'), K('c2')]);
  });
});
