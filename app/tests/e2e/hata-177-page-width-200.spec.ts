import { expect, test, type Page } from '@playwright/test';
import { loadDemoAndSettle } from './helpers/demo';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';

// hata-177: at 200 % text on a narrow phone the parcel page, the spraying register, Settings and Info were wider than the phone and the page slid sideways. Nothing may be hidden to fix it: the page is measured, and so is each box's own text.
const more = async (page: Page, row: string) => { await goTab(page, 'more'); await page.getByTestId(row).click(); };
const SCREENS: [string, (page: Page) => Promise<void>][] = [
  ['info', (p) => more(p, 'open-info')],
  ['register', (p) => more(p, 'open-register')],
  ['settings', (p) => openSettings(p)],
  ['parcel', async (p) => { await goTab(p, 'parcels'); await p.getByTestId('parcel-open').first().click(); }],
];

for (const sun of [false, true]) for (const [name, open] of SCREENS) {
  test(`200 % text${sun ? ' in Daylight mode' : ''}: the «${name}» screen is not wider than the phone at 320–430 px`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await iphone(page);
    await page.addStyleTag({ content: 'html { font-size: 200%; } html[data-sun] { font-size: 225%; }' });
    await openSettings(page); await loadDemoAndSettle(page);
    await open(page);
    await expect(page.locator('.ds-appbar[data-mode="back"]')).toBeVisible();
    if (sun) await page.evaluate(() => { document.documentElement.dataset.sun = ''; });
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
    for (const width of [320, 340, 359, 360, 375, 390, 430]) {
      await page.setViewportSize({ width, height: 667 });
      const measure = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      await expect.soft.poll(measure, { message: `${name} ${width}: sideways`, timeout: 2000 }).toBeLessThanOrEqual(0);
      // a button whose own words are wider than the button (the page may hide it behind a clipping card)
      const cut = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('main .fact > *, main .fieldwork-buttons .btn, main .register-cause-head')].filter((e) => e.getClientRects().length && e.scrollWidth - e.clientWidth > 1).map((e) => e.textContent?.slice(0, 30)));
      expect.soft(cut, `${name} ${width}: cut text`).toEqual([]);
    }
  });
}
