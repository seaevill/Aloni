import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SHEET_SECTIONS, pairsWithoutSignedLabel } from '../../src/content/agronomist-sheet';
import type { Row } from '../../src/db/schema';
import { signedLabelFor } from '../helpers/labels';

// tp-13: the sheet lists EVERY [SET] of docs/plan/RULES.md as an empty box. It never carries a value of its own.
const RULES = readFileSync(new URL('../../../docs/plan/RULES.md', import.meta.url), 'utf8').split('\n');
const EL = JSON.parse(readFileSync(new URL('../../src/i18n/el.json', import.meta.url), 'utf8')) as Record<string, string>;

// [SET] lines per rule id: the ### ID: headings, plus the «Weather inputs» section, which comes before the first rule.
function setLinesByRule(): Map<string, number> {
  const out = new Map<string, number>();
  let rule = '';
  for (const line of RULES) {
    const h = /^### ([A-Z0-9-]+):/.exec(line);
    if (h) rule = h[1]!;
    else if (/^## Weather inputs/.test(line)) rule = 'WEATHER';
    else if (/^## /.test(line) || /^---/.test(line)) rule = '';
    if (rule && line.includes('[SET')) out.set(rule, (out.get(rule) ?? 0) + 1);
  }
  return out;
}

describe('«Φύλλο για τον γεωπόνο»: every [SET] of RULES.md is an empty box', () => {
  it('every rule that has a [SET] line has a section, with at least one box per [SET] line', () => {
    const wanted = setLinesByRule();
    expect(wanted.size).toBeGreaterThanOrEqual(15);
    for (const [rule, lines] of wanted) {
      const section = SHEET_SECTIONS.find((s) => s.rule === rule);
      expect(section, 'no section for ' + rule).toBeDefined();
      expect(section!.items.length, rule + ': ' + lines + ' [SET] lines').toBeGreaterThanOrEqual(lines);
    }
  });
  it('no section names a rule that is not in RULES.md; every section title is an existing Greek key (nothing invented)', () => {
    const ids = new Set(RULES.flatMap((l) => { const h = /^### ([A-Z0-9-]+):/.exec(l); return h ? [h[1]!] : []; })).add('WEATHER');
    for (const s of SHEET_SECTIONS) {
      expect(ids.has(s.rule), s.rule).toBe(true);
      expect(EL[s.titleKey], s.titleKey).toBeTruthy();
    }
  });
  it('escape attempt: a box carries no number, default or text of its own (only rule, param id and unit; ids have no digits)', () => {
    for (const s of SHEET_SECTIONS) {
      for (const it of s.items) {
        expect(Object.keys(it).every((k) => ['param', 'unit'].includes(k)), s.rule).toBe(true);
        expect(it.param).toMatch(/^[a-z_]+$/);
        expect(it.unit ?? '').not.toMatch(/\d/);
      }
      expect(new Set(s.items.map((i) => i.param)).size).toBe(s.items.length);
    }
  });
});

const row = (over: Record<string, unknown>): Row => ({ id: 'x', farm_id: 'f', created_at: '2026-11-01T00:00:00.000Z', updated_at: '2026-11-01T00:00:00.000Z', deleted_at: null, ...over } as Row);

describe('product × crop pairs without a signed label', () => {
  const plantings = [row({ id: 'pl1', crop_id: 'c1' }), row({ id: 'pl2', crop_id: 'c2' })];
  const links = [row({ id: 'l1', job_id: 'j1', planting_id: 'pl1' }), row({ id: 'l2', job_id: 'j2', planting_id: 'pl2' })];
  const sprays = [row({ id: 's1', job_id: 'j1', product_id: 'p1', sprayed_at: '2026-11-10T08:00:00.000Z' }), row({ id: 's2', job_id: 'j2', product_id: 'p1', sprayed_at: '2026-11-11T08:00:00.000Z' })];
  it('a used pair with no label is listed; a used pair with a signed label is not', () => {
    const got = pairsWithoutSignedLabel({ sprays, links, plantings, labels: [signedLabelFor('p1', 'c1')] });
    expect(got).toEqual([{ productId: 'p1', cropId: 'c2' }]);
  });
  it('a pair whose label was edited after the signature (status «changed») is still listed', () => {
    const edited = { ...signedLabelFor('p1', 'c1'), phi_days: '9' };
    expect(pairsWithoutSignedLabel({ sprays, links, plantings, labels: [edited, signedLabelFor('p1', 'c2')] })).toEqual([{ productId: 'p1', cropId: 'c1' }]);
  });
  it('a label entered but never used is listed too; a deleted label does not count as signed', () => {
    const gone = { ...signedLabelFor('p1', 'c1'), deleted_at: '2026-11-12T00:00:00.000Z' };
    const got = pairsWithoutSignedLabel({ sprays: [], links: [], plantings, labels: [gone, row({ id: 'x', product_id: 'p9', crop_id: 'c1' })] });
    expect(got).toEqual([{ productId: 'p9', cropId: 'c1' }]);
  });
  it('nothing used and nothing entered gives no rows', () => {
    expect(pairsWithoutSignedLabel({ sprays: [], links: [], plantings, labels: [] })).toEqual([]);
  });
});
