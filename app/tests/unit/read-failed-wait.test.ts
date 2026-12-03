import { describe, expect, it } from 'vitest';
import type { Row } from '../../src/db/schema';
import { parcelFreeCount, parcelWait, plantingWait } from '../../src/summary/wait';
import { waitLine } from '../../src/ui/waitLine';

// hata-132 (safety rule 1): the waiting-period cards (parcels, crops, the wait sheet) are drawn from lists the phone may have FAILED to read; a failed read arrives as an empty list. `unreadable` says so: the answer is «unknown», never «free» and never «no spraying».
const pls: Row[] = [{ id: 'x', farm_id: 'f', parcel_id: 'P', crop_id: 'c1', status: 'growing' }, { id: 'y', farm_id: 'f', parcel_id: 'P', crop_id: 'c1', status: 'growing' }];
const NOW = '2026-11-29T06:00:00Z';

describe('unreadable tables', () => {
  it('control: with readable, empty tables the plantings are free', () => {
    expect(plantingWait('x', NOW, [], [], pls, []).state).toBe('free');
    expect(parcelWait('P', NOW, pls, [], [], []).state).toBe('free');
    expect(parcelFreeCount('P', NOW, pls, [], [], [])).toEqual({ free: 2, total: 2 });
  });
  it('escape attempt: an unreadable table never gives a free planting, a free field or a free count', () => {
    expect(plantingWait('x', NOW, [], [], pls, [], true).state).toBe('unknown');
    expect(parcelWait('P', NOW, pls, [], [], [], true).state).toBe('unknown');
    expect(parcelFreeCount('P', NOW, pls, [], [], [], true).free).toBe(0);
  });
  it('escape attempt: a field whose plantings could not be read is unknown, not an empty (free) field', () => {
    expect(parcelWait('P', NOW, [], [], [], [], true).state).toBe('unknown');
  });
  it('the card line says «unknown» and does not claim «no spraying»', () => {
    const line = waitLine(parcelWait('P', NOW, pls, [], [], [], true));
    expect(line).toContain('άγνωστο');
    expect(line).not.toContain('Χωρίς ψεκασμό');
  });
});
