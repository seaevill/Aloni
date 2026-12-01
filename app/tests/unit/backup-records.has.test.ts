import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { DEMO_FARM_ID } from '../../src/config';
import { hasRealRecords } from '../../src/backup/records';
import { TEST_FARM_ID, newDb, putParcel } from '../helpers/factories';

describe('hasRealRecords: is there anything on this phone worth a backup', () => {
  it('an empty farm has none', async () => { expect(await hasRealRecords(await newDb(), TEST_FARM_ID)).toBe(false); });
  it('a parcel of the real farm counts', async () => {
    const db = await newDb(); await putParcel(db);
    expect(await hasRealRecords(db, TEST_FARM_ID)).toBe(true);
  });
  it('a deleted parcel does not count', async () => {
    const db = await newDb(); await putParcel(db, { deleted_at: '2026-11-20T10:00:00Z' });
    expect(await hasRealRecords(db, TEST_FARM_ID)).toBe(false);
  });
  it('escape attempt: Demo-farm rows never make the real farm look full', async () => {
    const db = await newDb(); await putParcel(db, {}, DEMO_FARM_ID);
    expect(await hasRealRecords(db, TEST_FARM_ID)).toBe(false);
  });
});
