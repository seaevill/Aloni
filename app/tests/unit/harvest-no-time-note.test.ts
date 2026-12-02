import { describe, expect, it } from 'vitest';
import { supplyByCrop } from '../../src/orders/available';
import { noTimeCount } from '../../src/summary/today';
import { ensureLang, lang, tn } from '../../src/i18n';
import type { Row } from '../../src/db/schema';

// hata-81: «cut in 7 days» leaves out a harvest whose time cannot be read (hata-78 window). That is right (it cannot be placed in any day), but it must be SAID: a count when N > 0, nothing when N = 0, never counted as 0 crates.
const crops = [{ id: 'c', farm_id: 'f', slug: 'spinach' }, { id: 'c2', farm_id: 'f', slug: 'rocket' }] as Row[];
const plantings = [{ id: 'p', farm_id: 'f', crop_id: 'c', status: 'growing' }, { id: 'p2', farm_id: 'f', crop_id: 'c2', status: 'growing' }] as Row[];
const h = (pl: string, crates: string, at: unknown): Row => ({ id: pl + crates + String(at), farm_id: 'f', planting_id: pl, crates_str: crates, harvested_at: at } as Row);
const NOW = '2026-12-01T12:00:00Z';

describe('hata-81: harvests left out for want of a readable time are counted and told', () => {
  it('per crop: unreadable times are counted apart; the crates stay out of the 7-day sum, and readable ones are not counted as unreadable', () => {
    const rows = [h('p', '5', '2026-12-01T08:00:00Z'), h('p', '3', 'soon'), h('p', '2', undefined), h('p2', '4', 'x')];
    const s = supplyByCrop(NOW, crops, plantings, [], [], rows, []);
    expect(s.spinach?.cut7).toBe(5);
    expect(s.spinach?.noTime).toBe(2);
    expect(s.rocket?.noTime).toBe(1);
    expect(s.rocket?.cut7).toBe(0);
  });
  it('none unreadable: the count is 0 (so nothing is shown); an unreadable crate number is a different problem and is not counted here', () => {
    const rows = [h('p', '5', '2026-12-01T08:00:00Z'), h('p', 'many', 'soon')];
    expect(supplyByCrop(NOW, crops, plantings, [], [], rows, []).spinach?.noTime).toBe(0);
  });
  it('the whole farm (the share card): same rule', () => {
    expect(noTimeCount([h('p', '5', '2026-12-01T08:00:00Z'), h('p', '3', 'soon'), h('p2', '1', null), h('p2', '?', 'soon')])).toBe(2);
    expect(noTimeCount([h('p', '5', '2026-12-01T08:00:00Z')])).toBe(0);
  });
  it('the words: el/tr/en, singular and plural, the count in the sentence, no «0»', async () => {
    await ensureLang('tr'); await ensureLang('en');
    lang.value = 'el';
    expect(tn('ui.harvest.notime', 1)).toBe('Για 1 κοπή δεν διαβάζεται η ώρα· δεν την μετρήσαμε.');
    expect(tn('ui.harvest.notime', 3)).toBe('Για 3 κοπές δεν διαβάζεται η ώρα· δεν τις μετρήσαμε.');
    lang.value = 'tr';
    expect(tn('ui.harvest.notime', 2)).toBe('2 kesimin saati okunamıyor; saymadık.');
    lang.value = 'en';
    expect(tn('ui.harvest.notime', 1)).toBe('The time of 1 cut can’t be read; we didn’t count it.');
    expect(tn('ui.harvest.notime', 2)).toBe('The time of 2 cuts can’t be read; we didn’t count them.');
    lang.value = 'el';
  });
});
