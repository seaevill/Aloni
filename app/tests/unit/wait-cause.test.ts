import { describe, expect, it } from 'vitest';
import type { Row } from '../../src/db/schema';
import { unknownWaitCauses } from '../../src/summary/wait-cause';
import { plantingWait } from '../../src/summary/wait';
import { buildLabelUse, statusOf } from '../../src/labels/label-use';
import { signedLabelFor } from '../helpers/labels';

// ev-41: when a wait is unknown the sheet names the product(s) behind it and says which value is missing, ONLY as far as the records say. Nothing is guessed.
const NOW = '2026-11-14T08:00:00Z';
const pls: Row[] = [{ id: 'x1', farm_id: 'f', parcel_id: 'P', crop_id: 'cx' }];
const link = (job: string): Row => ({ id: `l-${job}`, farm_id: 'f', job_id: job, planting_id: 'x1' });
const spray = (id: string, product: string | undefined, over: Record<string, unknown> = {}): Row => ({ id, farm_id: 'f', job_id: 'j1', ...(product ? { product_id: product } : {}), sprayed_at: '2026-11-10T08:00:00Z', phi_days: '3', rei_hours: '24', ...over });
const f = (text: string) => ({ notOnLabel: false, text });
const unsignedLabel = (product: string, phi: string): Row => {
  const r = buildLabelUse({ productId: product, cropId: 'cx', target: '', source: '', kind: 'single', unit: 'ml/str', doseMin: f('0,025'), doseMax: f(''), phi: f(phi), rei: f('24'), maxApps: f('3') }, 'f', '2026-11-01T00:00:00.000Z', `lu-${product}`);
  if (!r.ok) throw new Error('setup');
  return r.row;
};
const causes = (sprays: Row[], labels: Row[]) => unknownWaitCauses('x1', NOW, [link('j1')], sprays, pls, labels);

describe('unknownWaitCauses', () => {
  it('no label for this crop: names the product, cause no_label', () => {
    expect(causes([spray('s1', 'pq')], [])).toEqual([{ productId: 'pq', cause: 'no_label' }]);
    expect(causes([spray('s1', 'pq')], [signedLabelFor('pq', 'other-crop')])).toEqual([{ productId: 'pq', cause: 'no_label' }]);
  });
  it('a complete label nobody signed: cause unsigned', () => {
    expect(causes([spray('s1', 'pq')], [unsignedLabel('pq', '7')])).toEqual([{ productId: 'pq', cause: 'unsigned' }]);
  });
  it('a label with the waiting value missing: cause missing_value (never a default)', () => {
    expect(causes([spray('s1', 'pq')], [unsignedLabel('pq', '')])).toEqual([{ productId: 'pq', cause: 'missing_value' }]);
  });
  it('hata-104: a signed label edited after signing: cause changed (its own reason, not «unsigned»); still never a default', () => {
    const edited: Row = { ...signedLabelFor('pq', 'cx'), phi_days: '1' };
    expect(statusOf(edited)).toBe('changed');
    expect(causes([spray('s1', 'pq')], [edited])).toEqual([{ productId: 'pq', cause: 'changed' }]);
    expect(plantingWait('x1', NOW, [link('j1')], [spray('s1', 'pq')], pls, [edited]).state).toBe('unknown');   // the gate is as before: not signed any more = unknown
  });
  it('hata-104: an unsigned label next to a changed one keeps cause unsigned (the nearer fix is to sign)', () => {
    const edited: Row = { ...signedLabelFor('pq', 'cx'), id: 'lu-2', phi_days: '1' };
    expect(causes([spray('s1', 'pq')], [unsignedLabel('pq', '7'), edited])).toEqual([{ productId: 'pq', cause: 'unsigned' }]);
  });
  it('hata-104: a signed label edited after signing: cause changed (its own reason, not «unsigned»); the gate is as before (unknown)', () => {
    const edited: Row = { ...signedLabelFor('pq', 'cx'), phi_days: '1' };
    expect(statusOf(edited)).toBe('changed');
    expect(causes([spray('s1', 'pq')], [edited])).toEqual([{ productId: 'pq', cause: 'changed' }]);
    expect(plantingWait('x1', NOW, [link('j1')], [spray('s1', 'pq')], pls, [edited]).state).toBe('unknown');
  });
  it('hata-104: an unsigned label next to a changed one keeps cause unsigned (the nearer fix is to sign)', () => {
    const edited: Row = { ...signedLabelFor('pq', 'cx'), id: 'lu-2', phi_days: '1' };
    expect(causes([spray('s1', 'pq')], [unsignedLabel('pq', '7'), edited])).toEqual([{ productId: 'pq', cause: 'unsigned' }]);
  });
  it('two products, only one is the reason: only that one is named; the same product twice is named once', () => {
    const labels = [signedLabelFor('ok', 'cx')];
    expect(causes([spray('s1', 'ok'), spray('s2', 'bad'), spray('s3', 'bad', { sprayed_at: '2026-11-11T08:00:00Z' })], labels)).toEqual([{ productId: 'bad', cause: 'no_label' }]);
  });
  it('escape attempts: a spray without a product id is never guessed; a known wait names nothing', () => {
    expect(causes([spray('s1', undefined)], [signedLabelFor('pq', 'cx')])).toEqual([{ productId: undefined, cause: 'other' }]);
    expect(causes([spray('s1', 'pq')], [signedLabelFor('pq', 'cx')])).toEqual([]);
    expect(plantingWait('x1', NOW, [link('j1')], [spray('s1', 'pq')], pls, [signedLabelFor('pq', 'cx')]).state).not.toBe('unknown');
  });
  it('a signed label whose stored spray period is unreadable: the cause is «other», not a guessed label problem', () => {
    expect(causes([spray('s1', 'pq', { phi_days: 'abc' })], [signedLabelFor('pq', 'cx')])).toEqual([{ productId: 'pq', cause: 'other' }]);
  });
});

describe('wording (ev-41)', () => {
  it('no screen text uses «δαχτυλίδι» (or the ring word in tr/en) for the wait sheet', async () => {
    for (const lang of ['el', 'tr', 'en'] as const) {
      const ui = (await import(`../../src/i18n/ui.${lang}.json`)).default as Record<string, string>;
      for (const [k, v] of Object.entries(ui)) if (k.startsWith('ui.wait.')) expect(v, `${lang} ${k}`).not.toMatch(/δαχτυλ|halka|\bring\b/i);
    }
  });
  it('hata-104: the general «ends» line is neutral (it states no reason a per-product line could contradict); the changed reason reuses the app\'s existing «changed after signing» wording', async () => {
    const want = { el: 'άγνωστο', tr: 'bilinmiyor', en: 'unknown' } as const;
    const chg = { el: /άλλαξε μετά την υπογραφή/i, tr: /imzadan sonra değişti/i, en: /changed after signing/i } as const;
    for (const lang of ['el', 'tr', 'en'] as const) {
      const ui = (await import(`../../src/i18n/ui.${lang}.json`)).default as Record<string, string>;
      expect(ui['ui.wait.ends.unknown'], lang).toBe(want[lang]);
      expect(ui['ui.wait.cause.changed'], lang).toMatch(chg[lang]);
      expect(ui['ui.wait.cause.changed'], lang).toContain('{p}');
    }
  });
});
