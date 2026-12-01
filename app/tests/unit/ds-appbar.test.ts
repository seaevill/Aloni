import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// dv-13: one app bar component for the tab screens; the forest band is gone from them. The back button (arrow + the PARENT screen's name) is part of the component for dt-4.
const SRC = new URL('../../src/ui/', import.meta.url);
const read = (rel: string): string => readFileSync(new URL(rel, SRC), 'utf8');

describe('app bar', () => {
  it('Σήμερα, Φυτά, Χωράφια, Αποθήκη and Άλλα all use the one AppBar and none keeps the forest band', () => {
    for (const f of ['Today.tsx', 'Crops.tsx', 'Parcels.tsx', 'Stock.tsx', 'More.tsx']) {
      const src = read(f);
      expect(src, f).toMatch(/<AppBar\b/);
      expect(src, f).not.toMatch(/today-head|class="band"/);
    }
  });
  it('the bar has a back button (arrow icon + the parent name), an actions slot, and ONE h1: in the bar on a tab root, below it when there is a back button', () => {
    const bar = read('ds/AppBar.tsx');
    expect(bar).toMatch(/<Icon name="back" \/><span>\{back\.label\}<\/span>/);
    expect(bar).toMatch(/data-testid={back\.testid \?\? 'appbar-back'\}/);   // dt-4: a screen may keep its own test id
    expect(bar).toMatch(/<h1 class="ds-appbar-title"/);
    expect(bar).toMatch(/const inBar = back === undefined;/);
    expect(read('ds/ds.css')).toMatch(/\.ds-appbar\[data-mode="title"\]\[data-line="yes"\] \.ds-appbar-title \{ font-size:var\(--t-row\)/);
  });
  it('the bar is sticky at 52 px with a token, a hairline after 8 px of scroll, and the chip replaces the strip', () => {
    const css = read('ds/ds.css');
    expect(css).toMatch(/\.ds-appbar \{[^}]*position:sticky;[^}]*min-height:var\(--appbar-h\)/);
    expect(read('tokens.css')).toMatch(/--appbar-h:52px/);
    expect(read('ds/AppBar.tsx')).toMatch(/scrollY >= 8/);
    expect(css).toMatch(/\.ds-appbar-chip\[data-shown="yes"\] \{ display:inline-flex/);
  });
  it('the shell keeps the sticky Demo strip only for screens without a bar (the Demo mark is never missing)', () => {
    expect(read('App.tsx')).toMatch(/<DemoRibbon unlessBar \/>/);
    expect(read('DemoRibbon.tsx')).toMatch(/unlessBar && appBars\.value > 0/);
    expect(read('WorkerApp.tsx')).toMatch(/<DemoRibbon \/>/);
  });
  // dt-4: the same bar on every screen that is not a tab
  it('every screen that is not a tab draws the one bar through BackBar (no topbar, no forest band), and each form that had no back button now has one', () => {
    expect(read('BackBar.tsx')).toMatch(/<AppBar\b/);
    expect(read('BackBar.tsx')).not.toMatch(/class="topbar"/);
    for (const f of ['ParcelDetail.tsx', 'Register.tsx', 'SprayForm.tsx', 'ParcelMap.tsx']) expect(read(f), f).not.toMatch(/class="band"|class="topbar"/);
    for (const f of ['HarvestForm.tsx', 'JobForm.tsx', 'ShareCard.tsx', 'StockForms.tsx', 'ProductForm.tsx', 'ParcelForm.tsx', 'PlantingForm.tsx', 'ObservationForm.tsx', 'LabelUseForm.tsx', 'AnalysisForm.tsx', 'ParcelMap.tsx']) expect(read(f), f).toMatch(/<BackBar\b/);
  });
  it('every sheet header has an icon slot (dt-4, finding 50)', () => {
    expect(read('ds/DetailSheet.tsx')).toMatch(/<span class="ds-sheet-icon" aria-hidden="true">\{icon \?\? <Icon name="info" \/>\}<\/span>/);
  });
});
