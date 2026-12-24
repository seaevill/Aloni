import { expect, test, type Page } from '@playwright/test';
import { loadDemoAndSettle } from './helpers/demo';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';

// hata-178: in Daylight mode the title under a back button («Εβδομαδιαία αναφορά») was held on one line (a rule meant for the bar title) and pushed the page sideways.
const title = (page: Page) => page.locator('.ds-appbar-titlerow h1');
// sideways overflow of the title itself, and the words of it that are drawn on two lines
const measure = (page: Page) => title(page).evaluate((h) => {
  const node = h.firstChild as Text;
  const split = [...node.data.matchAll(/\S+/g)].filter((m) => {
    const range = document.createRange();
    range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
    return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 1;
  }).map((m) => m[0]);
  return { over: Math.round(Math.max(h.scrollWidth - h.clientWidth, h.getBoundingClientRect().right - innerWidth)), split, page: document.documentElement.scrollWidth - innerWidth };
});

for (const zoom of [100, 200]) {
  test(`Daylight mode, ${zoom} % text: the weekly report title does not push the page sideways and no word is split`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await iphone(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });   // the title's size eases; measure the final size
    if (zoom === 200) await page.addStyleTag({ content: 'html { font-size: 200%; } html[data-sun] { font-size: 225%; }' });
    await openSettings(page); await loadDemoAndSettle(page);
    await goTab(page, 'more'); await page.getByTestId('open-weekly-report').click();
    await expect(title(page)).toBeVisible();
    await page.evaluate(() => { document.documentElement.dataset.sun = ''; });
    for (const width of [320, 340, 359, 360, 375, 390, 430]) {
      await page.setViewportSize({ width, height: 667 });
      const m = await measure(page);
      expect.soft(m.over, `${width}: title overflow`).toBeLessThanOrEqual(0);
      expect.soft(m.split, `${width}: split words`).toEqual([]);
      // at 200 % other parts of this screen are still wider than the phone (queued as hata-181)
      if (zoom === 100) expect.soft(m.page, `${width}: sideways`).toBeLessThanOrEqual(0);
      else console.log(`width ${width} page ${m.page}`);
    }
  });
}
