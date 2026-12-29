import 'fake-indexeddb/auto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEMO_FARM_ID } from '../../src/config';
import { applySeason } from '../../src/db/demo-season/load';
import { importDemo, type PrototypeData } from '../../src/db/import-demo';
import { FARM_TABLES, type Row } from '../../src/db/schema';
import type { Work } from '../../src/fieldwork/fieldwork';
import { cropStats } from '../../src/summary/crop-stats';
import { parcelWater, parcelYield } from '../../src/summary/parcel-yield';
import { newDb } from '../helpers/factories';

// The phone keeps `*_str` fields as decimal TEXT (repo/from-server.ts). The prototype file holds numbers, so the classic Demo showed «area missing» on a field that has an area.
const raw = (): PrototypeData => JSON.parse(readFileSync(new URL('../../../reference/prototype/data.json', import.meta.url), 'utf8')) as PrototypeData;
const load = async (data: PrototypeData, season = false) => { const db = await newDb(); await importDemo(db, data); if (season) await applySeason(db, '2026-11-26'); return db; };
const middle = async (db: Awaited<ReturnType<typeof load>>) => {
  const parcel = (await db.parcels.toArray()).find((r) => r.legacy_id === 'P2') as Row;
  return { parcel, plantings: await db.plantings.toArray(), harvests: await db.job_harvest.toArray() };
};
const irrigation = (parcelId: string): Work => ({ id: 'w1', farm_id: DEMO_FARM_ID, kind: 'irrigate', parcel_id: parcelId, m3: '16' } as unknown as Work);

describe('demo import: `*_str` numbers become decimal text (AL-07)', () => {
  it.each([['classic', false], ['season', true]] as const)('every `*_str` / `*_str_treated` value of the %s Demo is text', async (_name, season) => {
    const db = await load(raw(), season);
    const bad: string[] = []; let seen = 0;
    for (const t of FARM_TABLES) for (const r of await db[t].toArray()) for (const [k, v] of Object.entries(r)) {
      if (!(k.endsWith('_str') || k.endsWith('_str_treated')) || v === undefined) continue;
      seen += 1;
      if (typeof v !== 'string') bad.push(`${t}.${k}=${String(v)}`);
    }
    expect(seen).toBeGreaterThan(10);
    expect(bad).toEqual([]);
    // the rows demo-extra builds and writes apart (its own bulkPut) carry the same text
    const links = await db.job_plantings.toArray();
    expect(links.length).toBeGreaterThan(0);
    expect(links.filter((r) => typeof r.area_str_treated !== 'string')).toEqual([]);
  });

  it('classic Demo, Μεσαίο Χωράφι: the recorded 20 crates over its 8 στρ. = 2.5 per στρέμμα (arithmetic on the sample records, not an estimate)', async () => {
    const { parcel, plantings, harvests } = await middle(await load(raw()));
    expect(parcel.area_str).toBe('8');
    expect(parcelYield(parcel, plantings, harvests)).toMatchObject({ known: true, crates: 20, area: '8', perStrema: '2.5' });
    expect(parcelWater(parcel, [irrigation(String(parcel.id))])).toMatchObject({ known: true, m3: '16', perStrema: '2' });
    const parsley = plantings.find((p) => p.legacy_id === 'PL07') as Row;
    const stats = cropStats(String(parsley.crop_id), plantings.filter((p) => p.id === parsley.id), harvests);
    expect(stats).toMatchObject({ unusable: 0, yield: { perStrema: 20, n: 1 } });
  });

  it.each([['missing', undefined], ['zero', 0], ['negative', -2], ['not finite', Number.NaN], ['too large for text', 1e22]] as const)('area %s stays unknown (never filled in)', async (_name, area) => {
    const data = raw();
    const p2 = (data.parcels as Row[]).find((p) => p.id === 'P2') as Row;
    const pl07 = (data.plantings as Row[]).find((p) => p.id === 'PL07') as Row;
    if (area === undefined) { delete p2.area_str; delete pl07.area_str; } else { p2.area_str = area; pl07.area_str = area; }
    const { parcel, plantings, harvests } = await middle(await load(data));
    expect(parcelYield(parcel, plantings, harvests)).toMatchObject({ known: false, reason: 'no-area' });
    expect(parcelWater(parcel, [irrigation(String(parcel.id))])).toMatchObject({ known: false, reason: 'no-area' });
    const own = plantings.filter((p) => p.legacy_id === 'PL07');
    expect(cropStats(String(own[0]!.crop_id), own, harvests)).toEqual({ unusable: 1 });
    if (area === undefined || !Number.isFinite(area) || area >= 1e21) { expect('area_str' in parcel).toBe(false); }
  });

  it('a very small number keeps every digit (no exponent, no rounding)', async () => {
    const data = raw();
    ((data.parcels as Row[]).find((p) => p.id === 'P2') as Row).area_str = 1.5e-7;
    expect((await middle(await load(data))).parcel.area_str).toBe('0.00000015');
  });

  it('an unreadable crate number still makes the result unknown', async () => {
    const { parcel, plantings, harvests } = await middle(await load(raw()));
    const broken = harvests.map((h) => ({ ...h, crates_str: 'πολλές' }));
    expect(parcelYield(parcel, plantings, broken)).toMatchObject({ known: false, reason: 'unreadable' });
  });
});
