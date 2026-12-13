import { expect, test } from '@playwright/test';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// hata-30 (rk-1, 2026-12-13): the five weather days left Σήμερα (they are in the weather sheet); the three parts of the ONE weather line (range · wind and gusts · rain) must never run into each other («3–17 °C6 km/h»).
// Geometry: the text boxes of two parts never overlap and keep a visible gap, and no text leaves the card.
for (const width of [320, 375, 390]) {
  test(`the weather line keeps its three parts apart (${width} px)`, async ({ page }) => {
    await fixClock(page);   // the season Demo's 5 days then hold «0,5–15 °C» (a decimal), the widest text the strip shows
    await page.setViewportSize({ width, height: 667 });
    await page.goto('/');
    await openSettings(page);
    await loadDemoAndSettle(page, 'demo-season-load');
    await expect(page.getByTestId('demo-banner')).toBeVisible();
    await page.locator('nav.tabs [data-tab="today"]').click();
    await expect(page.getByTestId('wx-now-line').locator('span')).toHaveCount(3);
    const boxes = await page.evaluate(() => {
      const textBoxes = (el: Element) => {
        const out: { l: number; t: number; r: number; b: number; s: string }[] = [];
        const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let n = w.nextNode(); n; n = w.nextNode()) {
          if (!n.textContent || n.textContent.trim() === '') continue;
          const rg = document.createRange();
          rg.selectNodeContents(n);
          for (const r of Array.from(rg.getClientRects())) out.push({ l: r.left, t: r.top, r: r.right, b: r.bottom, s: n.textContent.trim() });
        }
        return out;
      };
      const card = document.querySelector('[data-testid=weather-strip]')!.getBoundingClientRect();
      return { card: { l: card.left, r: card.right }, cells: Array.from(document.querySelectorAll('[data-testid=wx-now-line] > span')).map((c) => textBoxes(c)) };
    });
    const clash: string[] = [];
    for (let i = 0; i < boxes.cells.length; i++) {
      for (let j = i + 1; j < boxes.cells.length; j++) {
        for (const a of boxes.cells[i]) {
          for (const b of boxes.cells[j]) {
            const sameBand = a.t < b.b && b.t < a.b;
            const gap = Math.max(b.l - a.r, a.l - b.r);
            if (sameBand && gap < 6) clash.push(`«${a.s}» and «${b.s}» are ${Math.round(gap)} px apart`);
          }
        }
      }
    }
    expect(clash, 'neighbouring weather cells touch or overlap').toEqual([]);
    for (const c of boxes.cells) {
      for (const b of c) {
        expect(b.l, `«${b.s}» stays inside the card (left)`).toBeGreaterThanOrEqual(boxes.card.l);
        expect(b.r, `«${b.s}» stays inside the card (right)`).toBeLessThanOrEqual(boxes.card.r);
      }
    }
  });
}
