import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { RPC_PREFIX } from '../../src/repo';
import { NOT_ON_LABEL } from '../../src/labels/label-use';
import { TOPO_KEYS } from '../../src/ui/ParcelForm';
import { STATUS_KEYS } from '../../src/ui/PlantingForm';
import { NOT_ON_LABEL_CODE, STATUS_WORDS, TOPO_WORDS, changedFields, showsKept } from '../../src/sync/conflict-typed';
import { isConflict } from '../../src/sync/rejection';
import { CONFLICT_CODE } from '../../src/sync/marks';
import { formatDate, t } from '../../src/i18n';

// ev-38 SHOULD 2: after a conflict the phone's row is the SERVER's version; what the person typed lives only in the refused op. The refused sheet shows the fields that differ, read-only, in the farmer's words:
// the app's own Greek labels, the app's own number and date formats (never rounded), no raw column names, no bookkeeping.
describe('what the person typed, after a conflict', () => {
  it('uses the existing Greek labels of the table\'s fields, never the column name', () => {
    const r = changedFields('parcels', { id: 'p1', name: 'Δικό μου', area_str: '0.8' }, { id: 'p1', name: 'Του άλλου', area_str: '0.5' });
    expect(r.map((f) => f.label)).toEqual([t('parcel.name'), t('parcel.area')]);
    expect(changedFields('workers', { name: 'Α' }, { name: 'Β' })[0]!.label).toBe(t('workers.name'));
    expect(changedFields('products', { name: 'Α', reg_no: '1' }, {}).map((f) => f.label)).toEqual([t('product.name'), t('product.regNo')]);
    expect(JSON.stringify(r)).not.toMatch(/area_str|name"/);
  });
  it('writes numbers the Greek way and never rounds: 0.8 → «0,8 στρ.», a dose 0.625 → «0,625», 0.250 keeps its zero', () => {
    const [area] = changedFields('parcels', { area_str: '0.8' }, { area_str: '0.5' });
    expect(area).toMatchObject({ typed: '0,8 στρ.', now: '0,5 στρ.' });
    const dose = changedFields('label_uses', { dose_min: '0.625', dose_max: '0.250', phi_days: '7', rei_hours: 'not_on_label', max_apps: '3' }, {});
    expect(dose.map((f) => f.typed)).toEqual(['0,625', '0,250', '7', t('labeluse.notOnLabel'), '3']);
    expect(dose.map((f) => f.label)).toEqual([t('labeluse.dose.min'), t('labeluse.dose.max'), t('labeluse.phi'), t('labeluse.rei'), t('labeluse.maxApps')]);
  });
  it('writes dates in the app\'s date format, and codes as Greek words (status, topography, units); a code with no word is «unknown», not printed', () => {
    expect(changedFields('plantings', { sown_on: '2026-11-20' }, {})[0]!.typed).toBe(formatDate('2026-11-20'));
    expect(changedFields('plantings', { sown_on: '2026-11-20' }, {})[0]!.typed).not.toContain('2026-11-20');
    expect(changedFields('parcels', { topo_class: 'slope' }, {})[0]!.typed).toBe(t('parcel.topo.slope'));
    expect(changedFields('label_uses', { dose_unit: 'ml/str' }, {})[0]!.typed).toBe(t('labeluse.unit.ml_str'));
    expect(changedFields('products', { type: 'fungicide', unit: 'L' }, {}).map((f) => f.typed)).toEqual([t('product.type.fungicide'), t('product.unit.l')]);
    expect(changedFields('products', { type: 'made-up-code' }, {})[0]!.typed).toBe(t('value.unknown'));
  });
  it('hides bookkeeping and fields with no label: who/when, archive marks, sign-offs, objects, unknown columns', () => {
    const typed = { id: 'p1', farm_id: 'f', name: 'x', device_id: 'd', actor_id: 'a', created_at: 't', updated_at: 't1', deleted_at: '2026-12-01T08:00:00Z', server_seq: 3, edit_reason: 'r', sign_off: { by: 'g', at: 't' }, edits: [{ a: 1 }], zzz_internal: 'q' };
    expect(changedFields('parcels', typed, { id: 'p1' }).map((f) => f.label)).toEqual([t('parcel.name')]);
    expect(changedFields('no_such_table', typed, {})).toEqual([]);
  });
  it('a missing current value is «unknown»; nothing is invented from a payload that is not an object; no difference gives nothing', () => {
    expect(changedFields('workers', { name: 'x' }, undefined)).toEqual([{ label: t('workers.name'), typed: 'x', now: t('value.unknown') }]);
    expect(changedFields('workers', null, {})).toEqual([]);
    expect(changedFields('workers', 'x', {})).toEqual([]);
    expect(changedFields('workers', { name: 'x' }, { name: 'x' })).toEqual([]);
  });
  it('a queued server call (rpc:…) has nothing to compare: the table is not a row table, so the old sentence is kept', () => {
    expect(changedFields(`${RPC_PREFIX}claim_job`, { job_id: 'j' }, undefined)).toEqual([]);
  });
  it('its small tables equal the forms\' (so a new status or topography cannot be missed)', () => {
    expect(STATUS_WORDS).toEqual(STATUS_KEYS); expect(TOPO_WORDS).toEqual(TOPO_KEYS); expect(NOT_ON_LABEL_CODE).toBe(NOT_ON_LABEL);
  });
  it('with nothing to list, the «stays on the phone» line is shown only where it is true: never for a real conflict on a table the list does not cover (the phone holds the server\'s row), still for an innocent op of a rolled-back group', () => {
    const real = { code: CONFLICT_CODE, reason: 'conflict: this record was changed on another phone after the version you saw' };
    for (const table of ['jobs', 'customer_orders', 'crops', 'stock_lots']) { expect(changedFields(table, { id: 'x', name: 'mine' }, { id: 'x', name: 'theirs' })).toEqual([]); expect(showsKept(real.code, real.reason)).toBe(false); }
    expect(changedFields('plantings', { crop_id: 'a' }, { crop_id: 'b' })).toEqual([]); expect(showsKept(real.code, real.reason)).toBe(false);
    expect(showsKept(CONFLICT_CODE, 'group rolled back: conflict: x')).toBe(true);
    expect(showsKept(CONFLICT_CODE, 'Group rolled back: conflict: x')).toBe(true);
    expect(showsKept(undefined, undefined)).toBe(true); expect(showsKept('P0001', 'harvest blocked')).toBe(true);
  });
  it('labels start with a capital at display time, also those taken from edit.f.* (planting status, sowing date)', () => {
    expect(changedFields('plantings', { sown_on: '2026-11-20', status: 'growing' }, {}).map((f) => f.label)).toEqual(['Σπορά', 'Κατάσταση']);
  });
  it('only a refusal for conflict is a conflict (by code, or by the server\'s own words)', () => {
    expect(isConflict('40001', undefined)).toBe(true);
    expect(isConflict('P0001', 'group rolled back: conflict: x')).toBe(true);
    expect(isConflict('P0001', 'harvest blocked')).toBe(false);
    expect(isConflict(undefined, undefined)).toBe(false);
  });
});
