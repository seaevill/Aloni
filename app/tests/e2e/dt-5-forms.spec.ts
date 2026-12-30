import { expect, test, type Page } from '@playwright/test';
import { goTab, openCustomers } from './helpers/tabs';
import { iphone, goTo } from './helpers/iphone';
import { settleLayout } from './helpers/settle';

// dt-5: forms that feel native on a phone (design council 2026-11-28, findings 68, 69, 70, 71, 73, 74, 76, 78, 79). One test per finding, 375 px.
test.use({ viewport: { width: 375, height: 812 } });

async function demo(page: Page): Promise<void> {
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
}
const openSpray = async (page: Page): Promise<void> => { await page.getByTestId('spray-open').click(); await expect(page.getByTestId('spray-save')).toBeVisible(); };

test('68: a form opens at the top and Back puts the page where it was', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 560 });   // short screen: Today is long enough to scroll
  await demo(page);
  await expect(page.getByTestId('cut-today')).toBeVisible();   // q-3n: «today-counts» is drawn as soon as the first five tables are read; the cut block and the safety cards follow later reads, and until then the page is too short to scroll (CI: scrollY 54 instead of 300)
  await settleLayout(page, 'today-counts');   // q-3n: and the stages after it (loads line, lazy rows) have stopped moving the page
  await page.evaluate(() => window.scrollTo(0, 300));      // hata-115: scrolled by hand. scrollIntoViewIfNeeded only scrolled while the page was still settling after the Demo load (the button sits at y 408, in view at 560 px); the Demo load now builds Σήμερα again
  expect(await page.evaluate(() => Math.round(window.scrollY))).toBeGreaterThan(150);      // the page really is scrolled
  await page.evaluate(() => { window.addEventListener('pointerdown', () => { (window as unknown as { __tapY: number }).__tapY = Math.round(window.scrollY); }, { capture: true, once: true }); });   // the click may still scroll the button clear of the bar: the place that counts is the one at the tap
  await page.getByTestId('spray-open').click();
  await expect(page.getByTestId('spray-save')).toBeVisible();
  const y0 = await page.evaluate(() => (window as unknown as { __tapY: number }).__tapY);
  expect(await page.evaluate(() => Math.round(window.scrollY))).toBe(0);
  await page.getByTestId('spray-back').click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBeGreaterThan(y0 - 40);
});

test('69: no grey iOS tap flash on the page or on a button', async ({ page }) => {
  await demo(page);
  for (const sel of ['body', 'nav.tabs button', '.btn']) {
    const c = await page.locator(sel).first().evaluate((e) => getComputedStyle(e).getPropertyValue('-webkit-tap-highlight-color'));
    expect(['transparent', 'rgba(0, 0, 0, 0)'], sel).toContain(c);
  }
});

test('70: the page leaves room under a field for the sticky save bar (scroll padding)', async ({ page }) => {
  await demo(page);
  await openSpray(page);
  const pad = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom));
  expect(pad).toBeGreaterThanOrEqual(72);
});

test('71: the bottom tabs are hidden inside the spray and harvest forms and come back after Back', async ({ page }) => {
  await demo(page);
  await expect(page.locator('nav.tabs')).toBeVisible();
  await openSpray(page);
  await expect(page.locator('nav.tabs')).toBeHidden();
  await page.getByTestId('spray-back').click();
  await expect(page.locator('nav.tabs')).toBeVisible();
  await page.getByTestId('harvest-open').click();
  await expect(page.locator('nav.tabs')).toBeHidden();
});

test('73: a parcel name starts with a capital letter, the ΟΣΔΕ code is never auto-corrected', async ({ page }) => {
  await iphone(page);
  await goTo(page, 'parcel-form');
  const attrs = (loc: ReturnType<Page['locator']>) => loc.evaluate((e) => ({ cap: e.getAttribute('autocapitalize'), fix: e.getAttribute('autocorrect'), spell: e.getAttribute('spellcheck') }));
  expect(await attrs(page.locator('main input.input').first())).toEqual({ cap: 'words', fix: null, spell: 'false' });
  expect(await attrs(page.getByTestId('parcel-osde'))).toEqual({ cap: 'characters', fix: 'off', spell: 'false' });
});

test('73: the new-customer name asks for capitals', async ({ page }) => {
  await demo(page);
  await goTab(page, 'more');
  await openCustomers(page);
  await page.getByTestId('customer-add').click();
  await expect(page.getByTestId('customer-name')).toHaveAttribute('autocapitalize', 'words');
});

test('74: every text box of the spray form tells the keyboard «next» or «done»', async ({ page }) => {
  await demo(page);
  await openSpray(page);
  await page.getByTestId('spray-more').locator('summary').click();
  const hints = await page.locator('main input.input:not([type="datetime-local"])').evaluateAll((els) => els.map((e) => e.getAttribute('enterkeyhint')));
  expect(hints.length).toBeGreaterThan(4);
  for (const h of hints) expect(['next', 'done']).toContain(h);
  expect(hints[hints.length - 1]).toBe('done');
});

test('76: the dose unit chips sit right under the dose box', async ({ page }) => {
  await demo(page);
  await openSpray(page);
  const gap = await page.evaluate(() => {
    const dose = document.querySelector<HTMLElement>('[data-testid="spray-dose"]')!.getBoundingClientRect();
    const units = document.querySelector<HTMLElement>('[data-testid="spray-units"]')!.getBoundingClientRect();
    return units.top - dose.bottom;
  });
  expect(gap).toBeGreaterThanOrEqual(0);
  expect(gap).toBeLessThan(90);
});

test('78: a customer phone number is a tap-to-call link', async ({ page }) => {
  await demo(page);
  await goTab(page, 'more');
  await openCustomers(page);
  await page.getByTestId('customer-add').click();
  await page.getByTestId('customer-name').fill('Μαρία Παπά');
  await page.getByTestId('customer-phone').fill('690 000 0000');
  await page.getByTestId('customer-save').click();
  await page.getByTestId('customer').filter({ hasText: 'Μαρία Παπά' }).click();
  await expect(page.locator('[data-testid="customer-phone-line"] a')).toHaveAttribute('href', 'tel:6900000000');
  await expect(page.getByTestId('customer-phone-line')).toContainText('690 000 0000');
});

test('79: a sheet does not pass its scrolling on to the page behind it', async ({ page }) => {
  await demo(page);
  await page.locator('.quick-fab').click();
  await expect(page.locator('.ds-sheet')).toBeVisible();
  expect(await page.locator('.ds-sheet-body').first().evaluate((e) => getComputedStyle(e).overscrollBehaviorY)).toBe('contain');
});
