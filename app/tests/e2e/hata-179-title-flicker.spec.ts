import { expect, test, type Page } from '@playwright/test';
import { loadDemoAndSettle } from './helpers/demo';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';

// hata-179: at 200 % text the bar shrinks when the page leaves the top. Scroll anchoring then moved the page back to hold the content in place, so the bar grew again, and so on: the title flickered between big and small.
// Only an engine with scroll anchoring can show it (Chromium does; anchoring stays on here, as on an Android phone).
const TABS = ['today', 'crops', 'parcels', 'orders', 'more'];

/** For each scroll position: how often data-line flipped in the 8 frames after the scroll, and where the page ended up. */
async function scan(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    const bar = document.querySelector('.ds-appbar')!;
    const frames = (n: number) => new Promise<void>((done) => { const f = () => (n-- <= 0 ? done() : requestAnimationFrame(f)); f(); });
    const bad: string[] = [];
    for (const y of [0, 8, 12, 16, 20, 24, 28, 32, 40, 48, 64, 80, 100]) {   // the loop sat between 16 and 32 px; further down the page moved back by the height the bar lost
      window.scrollTo(0, 0); await frames(2);
      let flips = 0;
      const seen = new MutationObserver((list) => { flips += list.length; });
      seen.observe(bar, { attributes: true, attributeFilter: ['data-line'] });
      window.scrollTo(0, y); await frames(8);
      seen.disconnect();
      if (flips > (y >= 8 ? 1 : 0) || window.scrollY !== y) bad.push(`scroll ${y}: ${flips} flips, ended at ${window.scrollY}`);
    }
    return bad;
  });
}

for (const sun of [false, true]) {
  test(`200 % text${sun ? ' in Daylight mode' : ''}: the bar title changes once when the page is scrolled and the page stays where it was put`, async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 375, height: 667 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await iphone(page);
    await page.addStyleTag({ content: 'html { font-size: 200%; } html[data-sun] { font-size: 225%; }' });
    await openSettings(page); await loadDemoAndSettle(page);
    if (sun) await page.evaluate(() => { document.documentElement.dataset.sun = ''; });
    for (const tab of TABS) {
      await goTab(page, tab);
      await expect(page.locator('.ds-appbar[data-mode="title"] .ds-appbar-title')).toBeVisible();
      if (tab === 'crops' || tab === 'parcels') await expect(page.getByTestId(`kpi-${tab}`)).toBeVisible();   // the count button is drawn after the database read
      for (const width of [320, 375]) {
        await page.setViewportSize({ width, height: 667 });
        expect.soft(await scan(page), `${tab} ${width} px`).toEqual([]);
      }
    }
  });
}
