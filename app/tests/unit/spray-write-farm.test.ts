import { beforeEach, describe, expect, it, vi } from 'vitest';

// hata-115 (safety rule 4), the last line of defence: the spray record is written only for the farm the form was opened for. The screen is also built again on a farm switch (App.tsx), which makes this unreachable
// from the screen today; this test keeps the guard itself from being removed or loosened: a record for another farm than the active one is never written, and the caller learns it (false) so the form can close.
const putMany = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock('../../src/repo', () => ({ putMany }));

import { writeSpray } from '../../src/ui/sprayWrite';

const rec = { ok: true as const, job: { id: 'j1' }, jobPlantings: [{ id: 'l1' }, { id: 'l2' }], spray: { id: 's1' }, movement: { id: 'm1' }, flags: [] };
const db = {} as never;
beforeEach(() => { putMany.mockClear(); });

describe('hata-115: writeSpray', () => {
  it('writes the job, its plantings, the spray and the stock movement when the farm is still the one it was opened for', async () => {
    expect(await writeSpray(db, rec as never, 'farm-real', 'farm-real')).toBe(true);
    expect(putMany).toHaveBeenCalledTimes(1);
    expect((putMany.mock.calls[0] as unknown as [unknown, Array<{ table: string }>])[1].map((w) => w.table)).toEqual(['jobs', 'job_plantings', 'job_plantings', 'job_spray', 'stock_movements']);
  });

  it('writes nothing when the active farm is not the farm the form was opened for (real -> Demo and Demo -> real)', async () => {
    expect(await writeSpray(db, rec as never, 'farm-real', 'farm-demo')).toBe(false);
    expect(await writeSpray(db, rec as never, 'farm-demo', 'farm-real')).toBe(false);
    expect(putMany).not.toHaveBeenCalled();
  });
});
