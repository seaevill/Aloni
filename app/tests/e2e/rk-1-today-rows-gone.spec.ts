import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';
import { setup, spray } from './helpers/farm';
import { closeCutList, openCutList } from './helpers/cut-list';
import { boxAtRest } from './helpers/settle';

// rk-1 (4c-2, Bora 2026-12-22): the planting rows are no longer drawn on Σήμερα; they live behind «Λίστα κοπής». What stays on Σήμερα: the card with the free count, the waiting/unknown count, the fields without a planting.
const block = (page: Page) => page.getByTestId('cut-today');
const rowParts = (page: Page) => block(page).locator('[data-testid="cut"], [data-testid="cut-harvest"], [data-testid="cut-line"], [data-testid="cut-held-group"], [data-testid="cut-source"], .cut-row');

async function demo(page: Page, width = 375): Promise<void> {
  await page.setViewportSize({ width, height: 812 });
  await page.clock.setFixedTime(new Date('2026-11-20T10:30:00Z'));
  await page.goto('/');
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(block(page)).toBeVisible();
}

test('Σήμερα draws no planting row; the free number and the held count match the sheet, and both open it', async ({ page }) => {
  await demo(page);
  await expect(page.getByTestId('today-held')).toBeVisible();
  await expect(rowParts(page)).toHaveCount(0);
  const held = (await page.getByTestId('today-held').innerText()).trim();
  const list = await openCutList(page);
  const free = await list.getByTestId('cut').and(list.locator('[data-state="free"]')).count();
  expect(free).toBeGreaterThan(0);
  expect(await list.getByTestId('cut').count() - free).toBe(Number(held.match(/\d+/)![0]));
  await closeCutList(page);
  expect((await page.getByTestId('num-cut').locator('strong').innerText()).trim()).toBe(String(free));
  await page.getByTestId('today-held').click();
  await expect(page.getByTestId('sheet-cut')).toBeVisible();
});

test('escape attempt: a sprayed planting never vanishes silently from Σήμερα: the held count says it, the free number does not count it', async ({ page }) => {
  await page.goto('/');
  await setup(page, true);
  await spray(page);
  await page.getByTestId('spray-save').click();
  await expect(page.getByTestId('spray-saved')).toBeVisible();
  await expect(page.getByTestId('today-held')).toContainText('1');
  await expect(page.getByTestId('num-cut').locator('strong')).toHaveText('0');
  await expect(rowParts(page)).toHaveCount(0);
});

for (const width of [320, 375]) {
  test(`at ${width} px the held row is a full tap target and nothing scrolls sideways`, async ({ page }) => {
    await demo(page, width);
    expect((await boxAtRest(page.getByTestId('today-held'))).height).toBeGreaterThanOrEqual(56);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
}

// Removing the rows exposed the weather card at 200 % text (text-200.spec.ts measures before the weather has loaded, so it saw this only sometimes): here the check waits for the tiles.
test('at 200 % text the loaded weather card does not push Σήμερα sideways', async ({ page }) => {
  await demo(page);
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });
  await expect(page.getByTestId('wx-tile').first()).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - 375)).toBeLessThanOrEqual(0);
});
