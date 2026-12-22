import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { setup, spray } from './helpers/farm';
import { loadDemoAndSettle } from './helpers/demo';
import { openCutList } from './helpers/cut-list';

// dv-8 (+ hata-18): the Κοπή block of Σήμερα. The big «Για κοπή σήμερα» number is the block's header; the plantings that are free to cut come first and OPEN
// (crop · field · last harvest · crates); the waiting and the unknown ones sit behind ONE count row and keep their drawn lock + text when it is opened; fields without a planting are ONE muted line.
test.use({ viewport: { width: 375, height: 812 } });

async function seasonDemo(page: Page): Promise<void> {
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('cut-today')).toBeVisible();
  await expect(page.getByTestId('num-cut')).toBeVisible();
}

test('the block is at most 750 px tall; «για κοπή» appears exactly once on Σήμερα; «(πατήστε)» is gone', async ({ page }) => {
  await seasonDemo(page);
  await page.waitForTimeout(800);
  const h = (await page.getByTestId('cut-today').boundingBox())!.height;
  expect(h, `the Κοπή block is ${h} px`).toBeLessThanOrEqual(750);
  const text = await page.locator('main').innerText();
  expect((text.match(/για κοπή/gi) ?? []).length, 'the words «για κοπή» on Σήμερα').toBe(1);
  expect(text).not.toContain('(πατήστε)');
  await expect(page.getByTestId('num-cut')).toHaveCount(1);
  expect(await page.locator('[data-testid="cut-today"] [data-testid="num-cut"]').count(), 'the big number is in the block header').toBe(1);
});

test('the free plantings come first and open: the first one starts inside the first screen, the held ones are closed behind a count row', async ({ page }) => {
  await seasonDemo(page);
  const rows = page.locator('[data-testid="cut"]');
  const first = rows.first();
  await expect(first).toHaveAttribute('data-state', 'free');
  await expect(first).toBeVisible();
  const box = (await first.boundingBox())!;
  expect(box.y + box.height, 'the first free row ends inside the 812 px screen').toBeLessThanOrEqual(812);
  const held = page.locator('[data-testid="cut"]:not([data-state="free"])');
  const nHeld = await held.count();
  expect(nHeld, 'the demo has waiting or unknown plantings').toBeGreaterThan(0);
  for (let i = 0; i < nHeld; i += 1) await expect(held.nth(i), 'a held planting is closed until the count row is tapped').toBeHidden();
  const row = page.getByTestId('today-held');
  await expect(row).toBeVisible();
  await expect(row).toContainText(String(nHeld));
});

test('escape attempt: a waiting or unknown planting is never drawn among the free ones, and opening the count row shows every one of them with its lock and text', async ({ page }) => {
  await seasonDemo(page);
  const outside = await page.locator('[data-testid="cut"]').evaluateAll((els) => els.filter((e) => !e.closest('[data-testid="cut-held-group"]')).map((e) => e.getAttribute('data-state')));
  expect(outside.length).toBeGreaterThan(0);
  expect(outside.every((s) => s === 'free'), `outside the held group: ${outside.join(',')}`).toBe(true);
  const nHeld = await page.locator('[data-testid="cut-held-group"] [data-testid="cut"]').count();
  await page.getByTestId('today-held').click();
  const held = page.locator('[data-testid="cut-held-group"] [data-testid="cut"]');
  await expect(held).toHaveCount(nHeld);
  for (let i = 0; i < nHeld; i += 1) {
    await expect(held.nth(i)).toBeVisible();
    await expect(held.nth(i).getByTestId('cut-line'), 'the drawn lock + the waiting text stay').toContainText(/αναμονή|Επανείσοδος/);   // hata-50: a free planting on a field with a re-entry line also sits here, with the field's re-entry wording
    expect(await held.nth(i).locator('.badge.calm').count(), 'a held planting never carries the calm «free» badge').toBe(0);
    expect(['from', 'unknown']).toContain(await held.nth(i).getAttribute('data-state'));
  }
  await expect(page.locator('[data-testid="cut-held-group"] .badge.blocked').first()).toBeVisible();
});

test('a free row says the last harvest and its crates; the empty fields are ONE muted line; the big number opens the cut sheet', async ({ page }) => {
  await seasonDemo(page);
  const list = await openCutList(page);
  const last = list.getByTestId('cut-last');
  await expect(last.first(), 'some free planting has been cut before').toBeVisible();   // waits for the rows (WebKit draws them later)
  await expect(last.first()).toContainText(/κλούβ/);
  await expect(list.getByTestId('cut-empty')).toHaveCount(1);
  await expect(list.getByTestId('cut-empty')).toContainText('Χωρίς φύτευση');
  await expect(list).toBeVisible();
});

test('real farm, one sprayed planting: nothing is free, so the held row is open and the planting shows its waiting text', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await page.locator('nav.tabs [data-tab="today"]').click();
  await spray(page);
  await page.getByTestId('spray-save').click();
  await page.locator('nav.tabs [data-tab="today"]').click();
  const card = (await openCutList(page)).getByTestId('cut').first();
  await expect(card).toBeVisible();
  await expect(card).toHaveAttribute('data-state', 'from');
  await expect(card.getByTestId('cut-line')).toContainText('αναμονή έως');
});
