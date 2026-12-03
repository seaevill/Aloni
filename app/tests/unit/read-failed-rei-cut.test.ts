import { describe, expect, it } from 'vitest';
import type { Row } from '../../src/db/schema';
import { reiToday } from '../../src/summary/rei';
import { cutToday } from '../../src/summary/cutlist';
import { cutFromParcel } from '../../src/spray/harvest';

// hata-130 (safety rule 1): when the phone could not READ the waiting-period tables, the pure functions get empty lists. `unreadable` is how the screen says so; the answer is «unknown», never «free» and never «no line».
const parcels: Row[] = [{ id: 'P', farm_id: 'f', name: 'Βόρειο' }, { id: 'Q', farm_id: 'f', name: 'Νότιο' }];
const pls: Row[] = [{ id: 'x', farm_id: 'f', parcel_id: 'P', crop_id: 'c1', status: 'growing' }, { id: 'y', farm_id: 'f', parcel_id: 'Q', crop_id: 'c1', status: 'growing' }];
const NOW = '2026-11-29T06:00:00Z';

describe('unreadable tables', () => {
  it('control: with readable, empty tables the planting is free and there is no re-entry line', () => {
    expect(cutToday(parcels, pls, [], [], String, NOW, []).lines.map((l) => l.state)).toEqual(['free', 'free']);
    expect(cutFromParcel('P', NOW, pls, [], [], [])).toEqual({ state: 'free' });
    expect(reiToday(parcels, NOW, '2026-11-29', pls, [], [], [])).toEqual([]);
  });
  it('escape attempt: unreadable tables never give a free planting or a free field', () => {
    const ct = cutToday(parcels, pls, [], [], String, NOW, [], new Map(), true);
    expect(ct.lines.map((l) => l.state)).toEqual(['unknown', 'unknown']);
    expect(ct.freeParcels).toBe(0);
    expect(cutFromParcel('P', NOW, pls, [], [], [], true)).toEqual({ state: 'unknown' });
  });
  it('escape attempt: unreadable tables give an «unknown» re-entry line for every field, never an empty list', () => {
    expect(reiToday(parcels, NOW, '2026-11-29', pls, [], [], [], true)).toEqual([
      { parcelId: 'P', parcel: 'Βόρειο', state: 'unknown', until: '' },
      { parcelId: 'Q', parcel: 'Νότιο', state: 'unknown', until: '' },
    ]);
    expect(reiToday([], NOW, '2026-11-29', [], [], [], [], true)).toEqual([{ parcelId: '', parcel: '', state: 'unknown', until: '' }]);   // no field could be read: one line without a name
  });
});
