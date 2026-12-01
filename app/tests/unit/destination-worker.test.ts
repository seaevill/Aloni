import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { newDb, TEST_FARM_ID } from '../helpers/factories';
import { destinationRecord, loadDestinations, saveDestination } from '../../src/stock/destination';

// hata-68: a worker's phone never stores the receiver's name or phone (owner only); the owner path is unchanged.
const dispatch = { d: 'dispatch' as const, name: ' Δημήτρης ', phone: ' 6922222222 ' };

describe('destinationRecord (the save builder)', () => {
  it('worker: keeps the choice, drops the receiver name and phone, even when they are passed in', () => {
    expect(destinationRecord(dispatch, true)).toEqual({ d: 'dispatch' });
    expect(destinationRecord({ d: 'store', name: 'x', phone: 'y' }, true)).toEqual({ d: 'store' });
  });
  it('owner: unchanged (trimmed name and phone kept for a direct dispatch, never for a store harvest)', () => {
    expect(destinationRecord(dispatch, false)).toEqual({ d: 'dispatch', name: 'Δημήτρης', phone: '6922222222' });
    expect(destinationRecord({ d: 'store', name: 'x', phone: 'y' }, false)).toEqual({ d: 'store' });
    expect(destinationRecord({ d: 'dispatch', name: '  ', phone: '' }, false)).toEqual({ d: 'dispatch' });
  });
});

describe('saveDestination', () => {
  it('escape attempt: the worker path writes nothing of the receiver to the phone, the owner path still does', async () => {
    const db = await newDb();
    await saveDestination(db, TEST_FARM_ID, 'h-worker', dispatch, true);
    await saveDestination(db, TEST_FARM_ID, 'h-owner', dispatch, false);
    const all = await loadDestinations(db, TEST_FARM_ID);
    expect(all['h-worker']).toEqual({ d: 'dispatch' });
    expect(all['h-owner']).toEqual({ d: 'dispatch', name: 'Δημήτρης', phone: '6922222222' });
    const raw = JSON.stringify(await db.settings.toArray());
    expect(raw.match(/6922222222/g)?.length).toBe(1);   // only the owner's record holds it
  });
});
