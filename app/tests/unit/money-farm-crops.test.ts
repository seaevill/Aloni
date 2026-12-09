import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { CATALOG } from '../../src/crops/catalog';
import { DEMO_FARM_ID } from '../../src/config';
import { farmCropSlugs, farmCropsFirst } from '../../src/crops/farm-crops';
import { newDb, TEST_FARM_ID as F } from '../helpers/factories';
import type { AppDB } from '../../src/db/schema';

const slugs = (xs: readonly { slug: string }[]): string[] => xs.map((x) => x.slug);

async function crop(db: AppDB, farm: string, slug: string): Promise<string> {
  const id = crypto.randomUUID();
  await db.crops.put({ id, farm_id: farm, slug });
  return id;
}
async function planting(db: AppDB, farm: string, cropId: string, over: Record<string, unknown> = {}): Promise<void> {
  await db.plantings.put({ id: crypto.randomUUID(), farm_id: farm, crop_id: cropId, ...over });
}

describe('Ταμείο → Έσοδο: the farm\'s own crops come first', () => {
  it('a crop that has a planting is listed before the ones that do not; the rest keep the catalogue order', async () => {
    const db = await newDb();
    await planting(db, F, await crop(db, F, 'rocket'));
    await planting(db, F, await crop(db, F, 'leek'));
    const own = await farmCropSlugs(db, F);
    expect([...own].sort()).toEqual(['leek', 'rocket']);
    const ordered = slugs(farmCropsFirst(CATALOG, own));
    expect(ordered.slice(0, 2)).toEqual(['rocket', 'leek']);               // catalogue order inside the farm's crops (rocket is before leek)
    expect(ordered.slice(2)).toEqual(slugs(CATALOG).filter((s) => s !== 'rocket' && s !== 'leek'));
  });

  it('nothing is lost: the ordered list holds every catalogue crop exactly once, whatever the farm grows', async () => {
    const db = await newDb();
    for (const c of CATALOG.slice(5, 9)) await planting(db, F, await crop(db, F, c.slug));
    const ordered = slugs(farmCropsFirst(CATALOG, await farmCropSlugs(db, F)));
    expect([...ordered].sort()).toEqual(slugs(CATALOG).sort());
    expect(new Set(ordered).size).toBe(CATALOG.length);
    expect(slugs(farmCropsFirst(CATALOG, new Set()))).toEqual(slugs(CATALOG));   // a farm with no planting: the old order, unchanged
  });

  it('a crop row without any planting is not "grown"; a removed planting does not count', async () => {
    const db = await newDb();
    await crop(db, F, 'dill');
    await planting(db, F, await crop(db, F, 'beet'), { deleted_at: '2026-11-01T00:00:00Z' });
    expect([...(await farmCropSlugs(db, F))]).toEqual([]);
  });

  it('escape attempt: the Demo farm\'s plantings never reach a real farm\'s list, and the other way round', async () => {
    const db = await newDb();
    await planting(db, DEMO_FARM_ID, await crop(db, DEMO_FARM_ID, 'spinach'));
    await planting(db, F, await crop(db, F, 'radish'));
    expect([...(await farmCropSlugs(db, F))]).toEqual(['radish']);
    expect([...(await farmCropSlugs(db, DEMO_FARM_ID))]).toEqual(['spinach']);
  });

  it('escape attempt (ev-65): a planting that points at the OTHER farm\'s crop id never lists that crop, in either direction', async () => {
    const db = await newDb();
    const real = await crop(db, F, 'radish'), demo = await crop(db, DEMO_FARM_ID, 'spinach');
    await planting(db, F, demo);               // the real farm's planting names a Demo crop id
    await planting(db, DEMO_FARM_ID, real);    // the Demo farm's planting names a real crop id
    expect([...(await farmCropSlugs(db, F))]).toEqual([]);              // without the plantings filter OR without the crops filter, one of these two crops leaks
    expect([...(await farmCropSlugs(db, DEMO_FARM_ID))]).toEqual([]);
  });
});
