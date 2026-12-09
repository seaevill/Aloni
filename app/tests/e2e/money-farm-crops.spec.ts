import { expect, test, type Page } from '@playwright/test';
import { goTab } from './helpers/tabs';
import { settleHistory } from './helpers/sheet';
import { CATALOG } from '../../src/crops/catalog';

test.use({ viewport: { width: 375, height: 812 } });

// ev-49 (1/2) U17: in Ταμείο → Έσοδο the crop picker lists the farm's own crops (a planting exists) first. Order only: every crop of the catalogue stays on the list.
async function realFarmWithRadish(page: Page): Promise<void> {
  const inputs = page.locator('main input.input');
  await goTab(page, 'parcels');
  await page.getByTestId('empty-state').locator('button').click();
  await inputs.nth(0).fill('Κάτω Κάμπος'); await inputs.nth(1).fill('0,5');
  await page.getByTestId('parcel-save').click();
  await expect(page.getByTestId('parcel-save')).toBeHidden();
  await settleHistory(page);
  await goTab(page, 'crops');
  await page.getByTestId('empty-state').locator('button').click();
  await page.getByRole('button', { name: 'Κάτω Κάμπος' }).click(); await page.getByRole('button', { name: 'Ραπάνι' }).click();
  await inputs.nth(0).fill('0,25');
  await page.getByTestId('planting-save').click();
  await expect(page.getByTestId('planting-save')).toBeHidden();
  await settleHistory(page);
}

const chips = (page: Page): Promise<string[]> => page.locator('[data-testid^="money-crop-"]').evaluateAll((els) => els.map((e) => (e.getAttribute('data-testid') ?? '').replace('money-crop-', '')));

test('a real farm that grows only radish sees radish first, and still all 17 crops', async ({ page }) => {
  await page.goto('/');
  await realFarmWithRadish(page);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-money').click();
  await page.getByTestId('money-add-in').click();
  await expect(page.getByTestId('money-crop-radish')).toBeVisible();
  await page.getByTestId('money-crop-radish').scrollIntoViewIfNeeded();
  await page.screenshot({ path: process.env.EV49_SHOT ?? 'test-results/ev-49.png' });
  const list = await chips(page);
  expect(list[0]).toBe('radish');
  expect([...list].sort()).toEqual(CATALOG.map((c) => c.slug).sort());      // nothing lost, nothing doubled
  expect(list.slice(1)).toEqual(CATALOG.map((c) => c.slug).filter((s) => s !== 'radish'));
});

test('a real farm with no planting sees the catalogue order, unchanged', async ({ page }) => {
  await page.goto('/');
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-money').click();
  await page.getByTestId('money-add-in').click();
  await expect(page.getByTestId('money-crop-spinach')).toBeVisible();
  expect(await chips(page)).toEqual(CATALOG.map((c) => c.slug));
});

// ev-65 (3): the farm's crops cannot be read (the phone refuses every read of `plantings`): Money.tsx falls back to an empty set, so the picker keeps the catalogue order and loses nothing.
// The refusal comes from the test side only (same pattern as supply-read-failed.spec.ts); it is switched on after the planting exists, right before the screen opens.
const BREAK_PLANTINGS = `(() => {
  const bad = (self) => { const n = (self.objectStore ? self.objectStore.name : self.name); if (window.__breakRead && n === 'plantings') throw new DOMException('read refused by the test', 'UnknownError'); };
  for (const [proto, names] of [[IDBIndex.prototype, ['getAll', 'openCursor', 'openKeyCursor', 'get', 'count']], [IDBObjectStore.prototype, ['getAll', 'openCursor', 'get', 'count']]]) {
    for (const m of names) { const orig = proto[m]; proto[m] = function (...a) { bad(this); return orig.apply(this, a); }; }
  }
})();`;

test('a refused read of the farm\'s plantings keeps the catalogue order and every crop', async ({ page }) => {
  await page.addInitScript(BREAK_PLANTINGS);
  await page.goto('/');
  await realFarmWithRadish(page);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.evaluate(() => { (window as unknown as { __breakRead: boolean }).__breakRead = true; });
  await page.getByTestId('open-money').click();
  await page.getByTestId('money-add-in').click();
  await expect(page.getByTestId('money-crop-spinach')).toBeVisible();
  expect(await chips(page)).toEqual(CATALOG.map((c) => c.slug));      // radish is NOT pulled to the front, nothing is lost
});
