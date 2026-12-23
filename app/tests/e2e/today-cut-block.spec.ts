import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { setup, spray } from './helpers/farm';
import { loadDemoAndSettle } from './helpers/demo';
import { openCutList } from './helpers/cut-list';

// dv-8 (+ hata-18): the Κοπή block of Σήμερα. The big «Για κοπή σήμερα» number is the block's header; rk-1 (4c-2): the planting rows are in «Λίστα κοπής», the free ones first
// (crop · field · last harvest · crates); Σήμερα keeps ONE count row for the waiting and the unknown ones, which keep their drawn lock + text in the list; fields without a planting are ONE muted line.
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

test('the free plantings come first in the list; Σήμερα counts the held ones in one row inside the first screen', async ({ page }) => {
  await seasonDemo(page);
  const row = page.getByTestId('today-held');
  const box = (await row.boundingBox())!;
  expect(box.y + box.height, 'the count row ends inside the 812 px screen').toBeLessThanOrEqual(812);
  const said = Number((await row.innerText()).match(/\d+/)![0]);
  const rows = (await openCutList(page)).locator('[data-testid="cut"]');
  await expect(rows.first()).toHaveAttribute('data-state', 'free');
  expect(said, 'the demo has waiting or unknown plantings').toBeGreaterThan(0);
  await expect(page.getByTestId('sheet-cut').locator('[data-testid="cut"]:not([data-state="free"])')).toHaveCount(said);
});

test('escape attempt: a waiting or unknown planting is never drawn as free in the list: each keeps its lock and text', async ({ page }) => {
  await seasonDemo(page);
  const held = (await openCutList(page)).locator('[data-testid="cut"]:not([data-state="free"])');
  await expect(held.first()).toBeVisible();
  for (let i = 0; i < await held.count(); i += 1) {
    await expect(held.nth(i).getByTestId('cut-line'), 'the drawn lock + the waiting text stay').toContainText(/αναμονή|Επανείσοδος/);   // hata-50: a free planting on a field with a re-entry line sits here too, with the field's re-entry wording
    expect(await held.nth(i).locator('.badge.calm').count(), 'a held planting never carries the calm «free» badge').toBe(0);
    expect(['from', 'unknown']).toContain(await held.nth(i).getAttribute('data-state'));
  }
  await expect(page.getByTestId('sheet-cut').locator('.badge.blocked').first()).toBeVisible();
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

test('real farm, one sprayed planting: nothing is free, and the planting shows its waiting text', async ({ page }) => {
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
