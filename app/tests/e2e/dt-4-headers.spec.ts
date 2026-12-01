import { expect, test, type Page } from '@playwright/test';
import { goTab } from './helpers/tabs';
import { iphone, goTo } from './helpers/iphone';

// dt-4: the same header on every screen that is not a tab (design council 2026-11-28, findings 37, 38, 50, 88). 375 px.
test.use({ viewport: { width: 375, height: 812 } });

async function demo(page: Page): Promise<void> {
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
}

/** The one header: a sticky app bar with a back button, no old band or topbar, and the screen's own h1 still there. */
async function oneHeader(page: Page, name: string): Promise<void> {
  await expect(page.locator('main .ds-appbar'), name).toHaveCount(1);
  await expect(page.locator('main .ds-appbar [data-testid="appbar-back"], main .ds-appbar button.back'), name).toHaveCount(1);
  expect(await page.locator('main .topbar, main header.band').count(), `${name}: the old band/topbar is gone`).toBe(0);
  expect(await page.locator('main h1:visible').count(), `${name}: one title`).toBe(1);
  expect(await page.locator('main .ds-appbar').evaluate((e) => getComputedStyle(e).position), name).toBe('sticky');
}

test('37: every screen that is not a tab has the one app bar with a back button (forms, details, lists)', async ({ page }) => {
  await demo(page);
  await page.getByTestId('harvest-open').click();
  await oneHeader(page, 'harvest form');
  await page.getByTestId('appbar-back').click();                         // the back button leaves without saving
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.getByTestId('spray-open').click();
  await oneHeader(page, 'spray form');
  await page.getByTestId('spray-back').click();
  await goTab(page, 'parcels');
  await page.getByTestId('parcel-open').first().click();
  await oneHeader(page, 'parcel detail');
  await page.getByTestId('detail-back').click();
  await goTab(page, 'crops');
  await page.locator('.crop-card').first().click();
  await oneHeader(page, 'crop detail');
  await page.getByTestId('detail-back').click();
  await goTo(page, 'money');
  await oneHeader(page, 'money');
  await page.getByTestId('money-back').click();
  await page.getByTestId('open-settings').click();
  await oneHeader(page, 'settings');
  await page.getByRole('button', { name: 'Επιστροφή' }).click();
  await page.getByTestId('open-workers').click();
  await oneHeader(page, 'workers');
});

test('37: the forms of an empty farm (parcel, product) have the bar too, and the back button leaves them', async ({ page }) => {
  await iphone(page);
  await goTo(page, 'parcel-form');
  await oneHeader(page, 'parcel form');
  await page.getByRole('button', { name: 'Επιστροφή' }).click();
  await expect(page.getByTestId('empty-state')).toBeVisible();
  await goTo(page, 'product-form');
  await oneHeader(page, 'product form');
});

test('38: a scrolled screen never puts the bar under the Demo strip: the bar stays on top, the strip leaves and the chip takes over', async ({ page }) => {
  await demo(page);
  await goTab(page, 'more');
  await page.getByTestId('open-settings').click();
  await expect(page.getByTestId('demo-banner')).toHaveCount(1);          // the ONE Demo mark (the shell's sticky strip is not drawn as well)
  expect(await page.getByTestId('demo-banner').evaluate((e) => getComputedStyle(e).position)).toBe('static');
  await page.evaluate(() => window.scrollTo(0, 500));
  await expect(page.getByTestId('demo-chip')).toBeVisible();
  const hit = await page.evaluate(() => {
    const back = document.querySelector('.ds-appbar button.back, .ds-appbar [data-testid="appbar-back"]');
    if (!back) return 'no back button';
    const r = back.getBoundingClientRect();
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return back.contains(top) ? 'ok' : `covered by ${top?.className ?? 'nothing'}`;
  });
  expect(hit).toBe('ok');
});

test('50: every sheet header has an icon slot (one rule, not «sometimes»)', async ({ page }) => {
  await demo(page);
  await page.getByTestId('quick-open').click();                           // the quick menu has no icon of its own
  await expect(page.getByTestId('quick-menu')).toBeVisible();
  await expect(page.getByTestId('quick-menu').locator('.ds-sheet-head .ds-sheet-icon')).toHaveCount(1);
});
