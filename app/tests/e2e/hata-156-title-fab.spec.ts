import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// hata-156 (#1213 guard NITs): in Daylight mode («Φως ημέρας», text 112.5 %) at 320 px Σήμερα had two faults.
//   (a) the title «Σήμερα» broke inside the word; (b) the «+» sat over the end of a «Χωρίς φύτευση» row when the page is scrolled to its end.
// (a) the title is one line. (b) scrolled to the very end of the page, the «+» touches no text of Σήμερα.
test.use({ viewport: { width: 320, height: 700 } });
test('Daylight mode at 320 px: the Σήμερα title is not broken inside its word and the «+» covers no row text at the end of the page', async ({ page }) => {
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await openSettings(page);
  await page.getByTestId('sun-on').click();
  await expect(page.locator('html')).toHaveAttribute('data-sun', '');
  await goTab(page, 'today');
  await page.waitForTimeout(1500);
  await expect(page.getByTestId('cut-empty')).toBeAttached();   // the Demo has fields without a planting: the «Χωρίς φύτευση» line
  const measure = () => page.locator('main h1.ds-appbar-title').first().evaluate((e) => {
    const r = document.createRange(); r.selectNodeContents(e);
    return { text: e.textContent ?? '', lines: new Set([...r.getClientRects()].map((q) => Math.round(q.top))).size, sw: e.scrollWidth, cw: e.clientWidth };
  });
  const fabHits = () => page.evaluate(() => {
    const f = document.querySelector('[data-testid=quick-open]')!.getBoundingClientRect();
    const out: string[] = [];
    const w = document.createTreeWalker(document.querySelector('[data-testid=cut-empty]')!, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const r = document.createRange(); r.selectNodeContents(n);
      for (const q of r.getClientRects()) if (q.width > 0 && q.height > 0 && q.left < f.right && f.left < q.right && q.top < f.bottom && f.top < q.bottom) out.push(`«${(n.textContent ?? '').trim().slice(0, 40)}»`);
    }
    return out;
  });
  const top = await measure();
  expect(top.text).toBe('Σήμερα');
  expect(top.lines, 'the title is split over lines (page top)').toBe(1);
  expect(top.sw, 'the title is wider than its box (page top)').toBeLessThanOrEqual(top.cw);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  let checked = 0;
  for (let y = 0; y <= height; y += 40) {   // the bar has shrunk its title once the page has scrolled: every scroll position keeps the word whole and the «+» off the «Χωρίς φύτευση» text
    await page.evaluate((to) => window.scrollTo(0, to), y);
    await page.evaluate(() => new Promise<void>((d) => requestAnimationFrame(() => requestAnimationFrame(() => d()))));
    await page.waitForTimeout(350);   // the title's font-size transition
    const m = await measure();
    expect(m.lines, `the title is split over lines (scrolled to ${y})`).toBe(1);
    expect(m.sw, `the title is wider than its box (scrolled to ${y})`).toBeLessThanOrEqual(m.cw);
    expect(await fabHits(), `the «+» covers the «Χωρίς φύτευση» text (scrolled to ${y})`).toEqual([]);
    checked += 1;
  }
  expect(checked).toBeGreaterThan(3);
});
