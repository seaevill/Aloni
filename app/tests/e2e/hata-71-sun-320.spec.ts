import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// hata-71 (graphic designer F6): in Daylight mode («Φως ημέρας», html[data-sun], text 112.5 %) at 320 px every bottom-tab label broke inside its word («Σήμερ/α», «Παραγγελίε/ς») and Σήμερα
// scrolled sideways by 3 px because the four weather tiles did not fit. Labels stay whole on one line, the page does not scroll sideways. Colours are not touched.
test.use({ viewport: { width: 320, height: 700 } });
test('Daylight mode at 320 px: tab labels never break inside a word, and no tab scrolls sideways', async ({ page }) => {
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await openSettings(page);                                      // ev-48: the load opens Σήμερα; the daylight switch is on the settings page
  await page.getByTestId('sun-on').click();
  await expect(page.locator('html')).toHaveAttribute('data-sun', '');
  for (const tab of ['today', 'crops', 'parcels', 'orders', 'more']) {
    await goTab(page, tab);
    await page.waitForTimeout(1500);   // the weather tiles load after the tab opens
    const labels = await page.locator('nav.tabs .lbl').evaluateAll((els) => els.map((e) => {
      const r = document.createRange(); r.selectNodeContents(e);
      return { text: e.textContent ?? '', lines: new Set([...r.getClientRects()].map((q) => Math.round(q.top))).size, sw: e.scrollWidth, cw: e.clientWidth };
    }));
    expect(labels, tab).toHaveLength(5);
    for (const l of labels) { expect(l.lines, `${tab}: «${l.text}» is split over lines`).toBe(1); expect(l.sw, `${tab}: «${l.text}» is wider than its box`).toBeLessThanOrEqual(l.cw); }
    const w = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(w.sw, `${tab}: sideways scroll`).toBeLessThanOrEqual(w.cw);
  }
});
