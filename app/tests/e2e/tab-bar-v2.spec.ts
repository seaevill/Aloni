import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab } from './helpers/tabs';

// dv-14 + dv-11 (design v2): the bottom tab bar (five columns for the owner since dv-11) has ONE selection signal (dv-30b: the dark ink pill behind the icon and a bold ink label), a 24 px icon above a one-line 14/600 label, no hyphenation, columns sized by their label,
// a bar of 56 px plus the safe area (as before dv-14, so no first screen loses a row), every tab >= 56 px. At 320 and 375 px, in el/tr/en, no label wraps or is cut. If one ever does, this slice stops and asks for a shorter label (docs/design/v2/PLAN.md §4).
const INK = 'rgb(20, 32, 26)', INK2 = 'rgb(58, 70, 63)';

async function audit(page: Page) {
  return page.evaluate(() => {
    const nav = document.querySelector('nav.tabs')!;
    const bar = nav.getBoundingClientRect();
    const out = { barHeight: Math.round(bar.height), cols: [] as Array<Record<string, unknown>> };
    for (const b of nav.querySelectorAll<HTMLElement>('button')) {
      const lbl = b.querySelector<HTMLElement>('.lbl')!; const ico = b.querySelector<HTMLElement>('.ico')!; const svg = ico.querySelector('svg')!;
      const r = b.getBoundingClientRect(); const lr = lbl.getBoundingClientRect(); const ir = ico.getBoundingClientRect(); const sr = svg.getBoundingClientRect();
      const lcs = getComputedStyle(lbl); const bcs = getComputedStyle(b); const icos = getComputedStyle(ico); const before = getComputedStyle(b, '::before');
      const range = document.createRange(); range.selectNodeContents(lbl);
      out.cols.push({
        tab: b.dataset.tab, current: b.getAttribute('aria-current') === 'page', height: Math.round(r.height), lines: range.getClientRects().length,
        clipped: lbl.scrollWidth > lbl.clientWidth + 1 || b.scrollWidth > b.clientWidth + 1, labelSize: lcs.fontSize, labelWeight: lcs.fontWeight, hyphens: lcs.hyphens,
        iconPx: Math.round(sr.width), pill: `${Math.round(ir.width)}x${Math.round(ir.height)}`, pillBg: icos.backgroundColor, color: bcs.color, labelColor: lcs.color,
        flexBasis: bcs.flexBasis, flexGrow: bcs.flexGrow, markerBar: before.content !== 'none' && before.content !== 'normal' && parseFloat(before.height) > 0, labelBottom: Math.round(lr.bottom), btnBottom: Math.round(r.bottom),
      });
    }
    return out;
  });
}

for (const width of [320, 375]) {
  test(`tab bar at ${width} px, el/tr/en: one signal, one-line 14/600 labels, no cut label, 56-60 px bar, tabs >= 56 px`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: 812 });
    await iphone(page);
    await page.getByTestId('empty-state').locator('button').nth(1).click();
    await expect(page.getByTestId('demo-banner')).toBeVisible();      // hata-115: the Demo load has finished (a farm switch closes an open sheet and rebuilds the screen)
    for (const lang of ['EL', 'TR', 'EN']) {
      await goTab(page, 'more');
      await page.getByRole('button', { name: lang, exact: true }).click();
      for (const tab of ['today', 'crops', 'parcels', 'orders', 'more']) {
        await goTab(page, tab);
        await page.waitForTimeout(150);
        const a = await audit(page);
        const at = `${lang}/${tab}@${width}`;
        expect(a.barHeight, `${at}: bar height`).toBeGreaterThanOrEqual(56); expect(a.barHeight, `${at}: bar height`).toBeLessThanOrEqual(60);
        expect(a.cols.length).toBe(5);
        expect(a.cols.filter((c) => c.current).length, `${at}: exactly one selected tab`).toBe(1);
        for (const c of a.cols) {
          const n = `${at} ${String(c.tab)}`;
          expect(c.lines, `${n}: label on one line`).toBe(1);
          expect(c.clipped, `${n}: label not cut`).toBe(false);
          expect(c.height as number, `${n}: tab height`).toBeGreaterThanOrEqual(56);
          expect(c.labelSize, n).toBe('14px');
          expect(c.labelWeight, n).toBe(c.current ? '700' : '600');   // dv-30b: the selected label is bold, the others stay 600
          expect(c.hyphens, `${n}: never hyphenated`).not.toBe('auto');
          expect(c.iconPx, `${n}: 24 px icon`).toBe(24);
          expect(c.flexBasis, `${n}: column sized by its label`).toBe('auto');
          expect(c.flexGrow).toBe('1');
          expect(c.markerBar, `${n}: no second marker on the top edge`).toBe(false);
          if (c.current) { expect(c.pillBg, n).toBe(INK); if (width === 375) expect(c.pill, n).toBe('56x32'); else expect(c.pill, `${n}: at 320 px five columns share the bar, so the pill may shrink (44-56 px wide, 32 px high)`).toMatch(/^(4[4-9]|5[0-6])x32$/); expect(c.color, n).toBe(INK); expect(c.labelColor, n).toBe(INK); }
          else { expect(c.pillBg, n).toBe('rgba(0, 0, 0, 0)'); expect(c.labelColor, n).toBe(INK2); }
        }
      }
    }
  });
}
