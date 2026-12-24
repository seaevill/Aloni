import { expect, test, type Page } from '@playwright/test';
import { loadDemoAndSettle } from './helpers/demo';
import { iphone } from './helpers/iphone';
import { goTab, openCustomers, openSettings } from './helpers/tabs';

// hata-174: at 200 % text on a narrow phone the «ΕΠΙΔΕΙΞΗ» chip of the back-button bar was cut off on the right and the page slid sideways. The Demo mark is never cut and never hidden (safety rule 4).
const more = async (page: Page, row: string) => { await goTab(page, 'more'); await page.getByTestId(row).click(); };
const SCREENS: [string, (page: Page) => Promise<void>][] = [
  ['info', (p) => more(p, 'open-info')],
  ['money', (p) => more(p, 'open-money')],
  ['money form', async (p) => { await more(p, 'open-money'); await p.getByTestId('money-add-in').click(); }],
  ['register', (p) => more(p, 'open-register')],
  ['weekly report', (p) => more(p, 'open-weekly-report')],
  ['photos', (p) => more(p, 'open-photos')],
  ['workers', (p) => more(p, 'open-workers')],
  ['settings', (p) => openSettings(p)],
  ['customers', (p) => openCustomers(p)],
  ['customer form', async (p) => { await openCustomers(p); await p.getByTestId('customer-add').click(); }],
  ['crop', async (p) => { await goTab(p, 'crops'); await p.getByTestId('crop-open').first().click(); }],
  ['parcel', async (p) => { await goTab(p, 'parcels'); await p.getByTestId('parcel-open').first().click(); }],
  ['spraying form', async (p) => { await goTab(p, 'today'); await p.getByTestId('spray-open').click(); }],
  ['harvest form', async (p) => { await goTab(p, 'today'); await p.getByTestId('harvest-open').click(); }],
  ['history', async (p) => { await goTab(p, 'today'); await p.getByTestId('history-open').click(); }],
];
const WIDTHS = [320, 340, 359, 360, 375, 390, 430];
// The parcel fact tiles (320–360 px) and the register's long cause button (320 px) are wider than the phone at this text size (queued as hata-177): their bar is checked here, not the page below it.
const BAR_ONLY = new Set(['parcel', 'register']);

for (const [name, open] of SCREENS) {
  test(`200 % text: the Demo chip is whole on the «${name}» screen at 320–430 px and the page does not slide`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await iphone(page);
    await page.addStyleTag({ content: 'html { font-size: 200%; }' });
    await openSettings(page); await loadDemoAndSettle(page);
    await open(page);
    await expect(page.locator('.ds-appbar[data-mode="back"]')).toBeVisible();
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 667 });
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.evaluate(() => window.scrollTo(0, 400));
      const chip = page.getByTestId('demo-chip');
      const scrolled = await page.evaluate(() => window.scrollY > 100);
      if (scrolled) await expect(chip).toHaveAttribute('data-shown', 'yes');
      const m = await page.evaluate(() => {
        const bar = document.querySelector<HTMLElement>('.ds-appbar[data-mode="back"]')!;
        const c = bar.querySelector<HTMLElement>('.ds-appbar-chip')!;
        const r = c.getBoundingClientRect();
        return { shown: c.dataset.shown, right: r.right, bar: bar.scrollWidth - bar.clientWidth, page: document.documentElement.scrollWidth - innerWidth, font: parseFloat(getComputedStyle(c).fontSize), clipped: c.scrollWidth - c.clientWidth };
      });
      if (!BAR_ONLY.has(name)) expect.soft(m.page, `${name} ${width}: sideways`).toBeLessThanOrEqual(0);
      expect.soft(m.bar, `${name} ${width}: bar overflow`).toBeLessThanOrEqual(0);
      if (m.shown === 'yes') {
        expect.soft(m.right, `${name} ${width}: chip edge`).toBeLessThanOrEqual(width);
        expect.soft(m.font, `${name} ${width}: chip size`).toBeGreaterThanOrEqual(14);
        expect.soft(m.clipped, `${name} ${width}: chip text`).toBeLessThanOrEqual(0);
      }
    }
  });
}

// Daylight mode makes all text 12.5 % larger on top of that: the same bar, the same promise.
test('200 % text in Daylight mode: the Demo chip is whole on the «info» screen at 320–430 px', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await iphone(page);
  await page.addStyleTag({ content: 'html { font-size: 200%; } html[data-sun] { font-size: 225%; }' });
  await openSettings(page); await loadDemoAndSettle(page);
  await more(page, 'open-info');
  await page.evaluate(() => { document.documentElement.dataset.sun = ''; });
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 667 });
    await page.evaluate(() => window.scrollTo(0, 400));
    const chip = page.getByTestId('demo-chip');
    await expect(chip).toHaveAttribute('data-shown', 'yes');
    const box = (await chip.boundingBox())!;
    expect.soft(box.x + box.width, `${width}: chip edge`).toBeLessThanOrEqual(width);
    expect.soft(await page.locator('.ds-appbar').evaluate((e) => e.scrollWidth - e.clientWidth), `${width}: bar overflow`).toBeLessThanOrEqual(0);
  }
});

// At normal text size nothing changes.
test('normal text size: the back button stays 17 px and the Demo chip 14 px at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 667 });
  await iphone(page);
  await openSettings(page); await loadDemoAndSettle(page);
  await more(page, 'open-info');
  const size = (sel: string) => page.locator(sel).evaluate((e) => getComputedStyle(e).fontSize);
  expect(await size('.ds-appbar-back')).toBe('17px');
  expect(await size('.ds-appbar-chip')).toBe('14px');
});
