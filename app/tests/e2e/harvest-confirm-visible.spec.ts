import { expect, test, type Locator, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// hata-51: after a harvest is saved the confirmation must be IN the viewport (nobody scrolls to look for it: records are append-only, a second save is a duplicate), and not under the bottom bar or the «+».
// The page is NOT scrolled by the test between the save and the check.
const SIZES = [{ width: 375, height: 812 }, { width: 320, height: 640 }, { width: 430, height: 932 }];

async function seasonDemo(page: Page): Promise<void> {
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('cut-today')).toBeVisible();
  await page.waitForTimeout(800);
}

const chip = (page: Page): Locator => page.locator('div', { has: page.locator('h3', { hasText: /^Μεγάλος Κάμπος$/ }) }).getByTestId('harvest-chip').filter({ hasText: /^\s*Σπανάκι\s*$/ }).first();

async function expectClear(page: Page, el: Locator, what: string): Promise<void> {
  await expect(el, what).toBeVisible();
  const b = (await el.boundingBox())!;
  const vp = page.viewportSize()!;
  expect(b.y, `${what}: top ${b.y}`).toBeGreaterThanOrEqual(0);
  expect(b.y + b.height, `${what}: bottom ${b.y + b.height} of ${vp.height}`).toBeLessThanOrEqual(vp.height);
  expect(b.x, `${what}: left`).toBeGreaterThanOrEqual(0);
  expect(b.x + b.width, `${what}: right`).toBeLessThanOrEqual(vp.width);
  for (const cover of [page.locator('nav.tabs'), page.getByTestId('quick-open')]) {
    if ((await cover.count()) === 0) continue;
    const c = await cover.first().boundingBox();
    if (!c) continue;
    const overlap = b.x < c.x + c.width && b.x + b.width > c.x && b.y < c.y + c.height && b.y + b.height > c.y;
    expect(overlap, `${what} is under ${await cover.first().evaluate((e) => e.className || e.tagName)}`).toBe(false);
  }
  const hit = await el.evaluate((e) => { const r = e.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 8)); return !!top && (e === top || e.contains(top)); });
  expect(hit, `${what} is covered by something`).toBe(true);
}

for (const size of SIZES) {
  test.describe(`${size.width}x${size.height}`, () => {
    test.use({ viewport: size });

    test(`owner (O4): the confirmation «Η συγκομιδή καταγράφηκε.» is in the viewport right after the save`, async ({ page }) => {
      await seasonDemo(page);
      await page.getByTestId('harvest-open').click();
      await chip(page).click();
      await page.getByTestId('harvest-crates').fill('12');
      await page.getByTestId('harvest-cutby-option').filter({ hasText: 'Νίκος' }).click();
      await page.getByTestId('harvest-dest-store').click();
      await page.getByTestId('harvest-save').click();
      await expect(page.getByTestId('harvest-saved')).toHaveText('Η συγκομιδή καταγράφηκε.');
      await page.waitForTimeout(400);   // the scroll restore of the form runs a few frames
      await expectClear(page, page.getByTestId('harvest-saved'), 'owner confirmation');
    });

    test(`worker (W2): «Καταγράφηκαν 12 κλούβες – Σπανάκι» is in the viewport right after the save`, async ({ page }) => {
      await seasonDemo(page);
      await page.locator('nav.tabs [data-tab="more"]').click();
      await page.getByTestId('open-worker-view').click();
      await expect(page.getByTestId('worker-app')).toBeVisible();
      const ack = page.getByTestId('worker-data-ack');
      if (await ack.count()) await ack.click();
      await page.getByTestId('worker-tab-harvest').click();
      await chip(page).click();
      await page.getByTestId('harvest-more10').click();
      await page.getByTestId('harvest-more').click();
      await page.getByTestId('harvest-more').click();
      await page.getByTestId('harvest-dest-store').click();
      await page.getByTestId('worker-app').getByRole('button', { name: 'Καταγραφή', exact: true }).click();
      const line = page.getByTestId('harvest-saved-line');
      await expect(line).toContainText('12');
      await page.waitForTimeout(400);
      await expectClear(page, line, 'worker confirmation');
    });
  });
}
