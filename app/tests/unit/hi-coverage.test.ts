import { readFileSync, readdirSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import hi from '../../src/i18n/hi.json';
import el from '../../src/i18n/el.json';
import uiEl from '../../src/i18n/ui.el.json';
import uiHi from '../../src/i18n/ui.hi.json';
import uiTr from '../../src/i18n/ui.tr.json';
import uiEn from '../../src/i18n/ui.en.json';
import tr from '../../src/i18n/tr.json';
import en from '../../src/i18n/en.json';

// T12: everything a worker can reach has a Hindi text (no Greek fallback on the worker's own screens).
// every file that draws something on the worker's own screens: the screen itself, the harvest form, the update bar, the sync chip and the “queued” line (states), the back bar and the demo banner
const FILES = ['src/ui/WorkerApp.tsx', 'src/ui/HarvestForm.tsx', 'src/ui/useSubmit.ts', 'src/worker/held.ts', 'src/ui/UpdateBar.tsx', 'src/ui/states.tsx', 'src/ui/BackBar.tsx', 'src/ui/DemoRibbon.tsx', 'src/ui/Toast.tsx'];
const keysIn = (file: string): string[] => [...readFileSync(file, 'utf8').matchAll(/\b(?:t|ts|tn)\(\s*'([a-z0-9_.]+)'/g)].map((m) => m[1]);
const constKeys = (file: string): string[] => [...readFileSync(file, 'utf8').matchAll(/'((?:worker|harvest|spray|labeluse|unit|obs|observe|skip|job|queue|sync|value|product)\.[a-z0-9_.]+)'/g)].map((m) => m[1]);

describe('Hindi coverage of the worker screens', () => {
  it('every key used by the worker components exists in hi.json', () => {
    const used = new Set(FILES.flatMap((f) => [...keysIn(f), ...constKeys(f)]).flatMap((k) => (k in el ? [k] : [`${k}.one`, `${k}.other`].filter((x) => x in el))));
    const missing = [...used].filter((k) => !(k in hi));
    expect(missing).toEqual([]);
  });
  it('the worker group of keys is complete in hi.json', () => {
    const workerKeys = Object.keys(el).filter((k) => k.startsWith('worker.'));
    expect(workerKeys.filter((k) => !(k in hi))).toEqual([]);
  });
  it('the unknown-value text and every dose unit exist in Hindi (formatDose and the unit table are built from templates)', () => {
    const need = ['value.unknown', ...Object.keys(el).filter((k) => k.startsWith('labeluse.unit.') && k !== 'labeluse.unit.title')];
    expect(need.filter((k) => !(k in hi))).toEqual([]);
  });
  // hata-25: the first test above only looks at keys of el.json, so every `ui.*` key (ui.el.json) slipped through and showed Greek to a Hindi worker («Επαναλαμβανόμενες σήμερα»)
  it('every ui.* key the worker screens draw exists in ui.hi.json (no Greek fallback), and the repeating-jobs heading keys are there', () => {
    const UI_FILES = [...FILES, 'src/ui/Bell.tsx', 'src/ui/TomorrowNotes.tsx', 'src/ui/StartChips.tsx'];
    const used = new Set([...UI_FILES.flatMap((f) => [...keysIn(f), ...constKeys(f), ...[...readFileSync(f, 'utf8').matchAll(/'(ui\.[a-z0-9_.]+)'/g)].map((m) => m[1])]).filter((k) => k in uiEl), 'ui.rec.today', 'ui.rec.title']);
    expect([...used].filter((k) => !(k in uiHi)).sort()).toEqual([]);
  });
  it('the keys of el, tr and en stay equal (hi is the worker subset: a key it lacks falls back to Greek on the OWNER screens only)', () => {
    const keys = (d: Record<string, string>, u: Record<string, string>) => Object.keys({ ...d, ...u }).sort();
    expect(keys(tr, uiTr)).toEqual(keys(el, uiEl));
    expect(keys(en, uiEn)).toEqual(keys(el, uiEl));
  });
  it('src folder sanity: the worker files exist', () => {
    expect(readdirSync('src/ui')).toContain('WorkerApp.tsx');
  });
});

import { CATALOG, cropName } from '../../src/crops/catalog';
import { lang } from '../../src/i18n';
import { formatDose } from '../../src/i18n/format';
import { known } from '@aloni/rules-core';

describe('Hindi crop names and doses', () => {
  afterEach(() => { lang.value = 'el'; });
  it('every catalog crop has a Hindi name; the worker sees it beside the Greek one', () => {
    for (const c of CATALOG) expect(c.hi.length).toBeGreaterThan(0);
    expect(cropName(CATALOG[0], 'hi')).toBe('पालक · Σπανάκι');
  });
  it('a dose is printed with the Greek decimal comma in Hindi too (0,2, never rounded)', () => {
    lang.value = 'hi';
    expect(formatDose(known('0.2' as never))).toBe('0,2');
    expect(formatDose(known('0.250' as never))).toBe('0,250');
  });
});
