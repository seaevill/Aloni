import { describe, expect, it } from 'vitest';
import { changedFields } from '../../src/sync/conflict-typed';
import { isConflict } from '../../src/sync/rejection';

// ev-38 SHOULD 2: after a conflict the phone's row is the SERVER's version; what the person typed lives only in the refused op. The refused sheet shows the fields that differ, read-only, so the change can be made again.
describe('what the person typed, after a conflict', () => {
  it('lists only the fields that differ from the current row, with both values, in the typed row\'s order', () => {
    const typed = { id: 'p1', farm_id: 'f', name: 'Δικό μου', area_str: '0.8', note: null, updated_at: 't1', device_id: 'd', actor_id: 'a', edit_reason: 'edit' };
    const now = { id: 'p1', farm_id: 'f', name: 'Του άλλου', area_str: '0.8', note: null, updated_at: 't2', device_id: 'd2', actor_id: 'a2' };
    expect(changedFields(typed, now)).toEqual([{ field: 'name', typed: 'Δικό μου', now: 'Του άλλου' }]);
  });
  it('a field the current row does not have, or no current row at all, shows the typed value alone; objects are shown as text', () => {
    expect(changedFields({ id: 'p1', name: 'x', tags: ['a'] }, { id: 'p1' })).toEqual([{ field: 'name', typed: 'x', now: '' }, { field: 'tags', typed: '["a"]', now: '' }]);
    expect(changedFields({ id: 'p1', name: 'x' }, undefined)).toEqual([{ field: 'name', typed: 'x', now: '' }]);
  });
  it('nothing is invented: a payload that is not an object, or no differences, gives an empty list', () => {
    expect(changedFields(null, { id: 'p1' })).toEqual([]);
    expect(changedFields('x', { id: 'p1' })).toEqual([]);
    expect(changedFields({ id: 'p1', name: 'x' }, { id: 'p1', name: 'x' })).toEqual([]);
  });
  it('only a refusal for conflict is a conflict (by code, or by the server\'s own words)', () => {
    expect(isConflict('40001', undefined)).toBe(true);
    expect(isConflict('P0001', 'group rolled back: conflict: x')).toBe(true);
    expect(isConflict('P0001', 'harvest blocked')).toBe(false);
    expect(isConflict(undefined, undefined)).toBe(false);
  });
});
