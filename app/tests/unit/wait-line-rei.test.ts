import { describe, expect, it } from 'vitest';
import type { Row } from '../../src/db/schema';
import { t } from '../../src/i18n';
import { reiByParcel, reiToday } from '../../src/summary/rei';
import { parcelWait, plantingWait, type Wait } from '../../src/summary/wait';
import { reiWhen } from '../../src/ui/ReiLines';
import { waitLine } from '../../src/ui/waitLine';
import { signedLabelFor } from '../helpers/labels';

// hata-191 (safety): a re-entry line the caller has for the field is said on EVERY branch of the card line, not only on the «free» one. Every case below is built from records, by the same functions the screens use.
const NOW = '2026-11-29T06:00:00Z';
const parcels: Row[] = [{ id: 'P', farm_id: 'f', name: 'Βόρειο' }];
const pl = (id: string, crop: string, status = 'growing'): Row => ({ id, farm_id: 'f', parcel_id: 'P', crop_id: crop, status });
const link = (job: string, planting: string): Row => ({ id: `l-${job}`, farm_id: 'f', job_id: job, planting_id: planting });
const spray = (id: string, job: string, product: string, phi: string, rei: string): Row => ({ id, farm_id: 'f', job_id: job, product_id: product, sprayed_at: '2026-11-29T05:00:00Z', phi_days: phi, rei_hours: rei });
const reiText = (pls: Row[], links: Row[], sprays: Row[], labels: Row[], unreadable = false): string => {
  const line = reiByParcel(reiToday(parcels, NOW, '2026-11-29', pls, links, sprays, labels, unreadable)).get('P');
  expect(line, 'the field has a re-entry line').toBeDefined();
  return reiWhen(line!, t);
};
const says = (w: Wait, rei: string, state: Wait['state']) => {
  expect(w.state).toBe(state);
  const line = waitLine(w, rei);
  const base = waitLine(w);
  expect(line).toBe(`${base}${base.endsWith('.') ? ' ' : ' · '}${rei}`);   // the existing sentence, then the re-entry line
  expect(line).not.toContain('. ·');
};

describe('re-entry line on a card that waits, is planned or unknown', () => {
  it('a running planting beside one with a LATER re-entry end: the row says both ends', () => {
    const pls = [pl('a', 'ca'), pl('b', 'cb')];
    const links = [link('ja', 'a'), link('jb', 'b')];
    const sprays = [spray('s1', 'ja', 'pa', '1', '4'), spray('s2', 'jb', 'pb', '0', '72')];
    const labels = [signedLabelFor('pa', 'ca', '1', '4'), signedLabelFor('pb', 'cb', '0', '72')];
    const w = plantingWait('a', NOW, links, sprays, pls, labels);
    const rei = reiText(pls, links, sprays, labels);
    says(w, rei, 'running');
    expect(w.until! < '2026-12-02T05:00:00Z').toBe(true);   // the planting's own wait ends before the field may be entered
  });
  it('a planned planting on a sprayed field', () => {
    const pls = [pl('a', 'ca'), pl('n', 'cb', 'planned')];
    const links = [link('ja', 'a')]; const sprays = [spray('s1', 'ja', 'pa', '7', '24')]; const labels = [signedLabelFor('pa', 'ca')];
    says(plantingWait('n', NOW, links, sprays, pls, labels), reiText(pls, links, sprays, labels), 'planned');
  });
  it('a field with only a planned planting left (the sprayed one archived)', () => {
    const pls = [{ ...pl('a', 'ca'), deleted_at: '2026-11-29T05:30:00Z' }, pl('n', 'cb', 'planned')];
    const links = [link('ja', 'a')]; const sprays = [spray('s1', 'ja', 'pa', '7', '24')]; const labels = [signedLabelFor('pa', 'ca')];
    says(parcelWait('P', NOW, pls, links, sprays, labels), reiText(pls, links, sprays, labels), 'planned');
  });
  it('an unknown wait keeps «άγνωστο» and says the re-entry line, running or unknown', () => {
    const pls = [pl('a', 'ca'), pl('b', 'cb')];
    const links = [link('ja', 'a'), link('jb', 'b')];
    const sprays = [spray('s1', 'ja', 'pa', '7', '24'), spray('s2', 'jb', 'pb', '1', '48')];
    const signedB = [signedLabelFor('pb', 'cb', '1', '48')];
    says(plantingWait('a', NOW, links, sprays, pls, signedB), reiText(pls, links, sprays, signedB), 'unknown');   // a: no label = unknown; the field is locked until b's end
    says(plantingWait('a', NOW, links, sprays, pls, []), reiText(pls, links, sprays, []), 'unknown');
    expect(waitLine(plantingWait('a', NOW, links, sprays, pls, []))).toContain('άγνωστο');
  });
  it('unreadable tables: ONE «άγνωστο», never «free»; the re-entry line (unknown too) does not repeat it', () => {
    const w = parcelWait('P', NOW, [], [], [], [], true);
    const rei = reiText([], [], [], [], true);
    expect(waitLine(w, rei)).toBe(t('cut.unknown'));
    expect(waitLine(w, rei).match(/άγνωστο/g)).toHaveLength(1);
  });
  it('a sprayed planned planting beside a free growing one: the planned row says the line, the field row says it instead of «free»', () => {
    const pls = [pl('n', 'ca', 'planned'), pl('g', 'cb')];
    const links = [link('jn', 'n')]; const sprays = [spray('s1', 'jn', 'pa', '7', '24')]; const labels = [signedLabelFor('pa', 'ca')];
    const rei = reiText(pls, links, sprays, labels);
    says(plantingWait('n', NOW, links, sprays, pls, labels), rei, 'planned');
    const field = parcelWait('P', NOW, pls, links, sprays, labels);
    expect(field.state).toBe('free');
    expect(waitLine(field, rei).endsWith(` · ${rei}`)).toBe(true);
    expect(waitLine(field, rei)).not.toContain(t('cut.free'));
  });
  it('escape attempt: without a re-entry line nothing is added; a free planting with one never says «free»', () => {
    const pls = [pl('a', 'ca', 'planned')];
    expect(waitLine(plantingWait('a', NOW, [], [], pls, []))).not.toContain('Επανείσοδος');
    const free = plantingWait('a', NOW, [], [], [pl('a', 'ca')], []);
    expect(waitLine(free, 'X')).not.toContain(t('cut.free'));
    expect(waitLine(free, 'X').endsWith(' · X')).toBe(true);
  });
});
