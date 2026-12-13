import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openOrders, openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

// hata-67 (evidence B8, council Q2): for the same crop and day the board said «Λείπουν 20» and the crop sheet it opens said «Καλύπτεται από την αποθήκη». Now ONE function (orders/gap.ts) feeds the board,
// the crop sheet and the Σήμερα line, and until Bora chooses the formula every screen shows per-crop FACTS (ordered · in store · cut today), never a shortfall number and never a total across crops.
test.use({ viewport: { width: 375, height: 812 } });
const NOON_30 = '2026-11-20T10:30:00Z';   // 12:30 in Athens: the board is about TOMORROW
const SHORTFALL = /λείπουν|Λείπουν|λείπει|Λείπει|Καλύπτεται|καλύπτονται|Περισσεύ/;

async function seasonDemo(page: Page, instant = NOON_30): Promise<void> {
  await page.clock.setFixedTime(new Date(instant));
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
}
const norm = (s: string): string => s.replace(/\s+/g, ' ').trim();

/** The facts line of every board row, by crop name, and then the one the crop sheet shows for that crop. */
async function boardVsSheet(page: Page): Promise<Record<string, string>> {
  const board = page.getByTestId('loads-panel');
  await expect(board.getByTestId('tomorrow-row').first()).toBeVisible();
  const n = await board.getByTestId('tomorrow-row').count();
  const seen: Record<string, string> = {};
  for (let i = 0; i < n; i++) {
    const row = board.getByTestId('tomorrow-row').nth(i);
    const name = norm(await row.getByTestId('tomorrow-open').innerText());
    const onBoard = norm(await row.getByTestId('tomorrow-facts').innerText());
    await row.getByTestId('tomorrow-open').click();
    const sheet = page.getByTestId('tomorrow-sheet');
    await expect(sheet).toBeVisible();
    expect(norm(await sheet.getByTestId('tomorrow-facts').innerText()), `${name}: the sheet says the same as the board row`).toBe(onBoard);
    expect(await sheet.innerText(), `${name}: no shortfall verdict on the sheet`).not.toMatch(SHORTFALL);
    seen[name] = onBoard;
    await sheet.getByTestId('sheet-close').click();
    await expect(sheet).toHaveCount(0);
  }
  return seen;
}

test('every crop: the board row and the crop sheet show the same facts, before and after a load', async ({ page }) => {
  await seasonDemo(page);
  await openOrders(page);
  const before = await boardVsSheet(page);
  expect(before['Σπανάκι'], 'B8: ordered 20, in store 46, cut today 0').toBe('Παραγγέλθηκαν 20 · στην αποθήκη: 46 · σήμερα κόπηκαν 0');
  // mark the first customer of Σπανάκι as loaded (tomorrow's board): the store fact drops, ordered stays, and the board and the sheet still agree
  await page.getByTestId('loads-panel').getByTestId('tomorrow-open').filter({ hasText: 'Σπανάκι' }).click();
  const first = page.getByTestId('tomorrow-sheet').getByTestId('tomorrow-customer').first();
  await first.locator('xpath=..').getByTestId('tomorrow-loaded').click();
  await expect(first.locator('xpath=..').getByTestId('tomorrow-loaded')).toContainText('Φορτώθηκε');
  await page.getByTestId('tomorrow-sheet').getByTestId('sheet-close').click();
  const after = await boardVsSheet(page);
  expect(after['Σπανάκι']).toMatch(/^Παραγγέλθηκαν 20 · στην αποθήκη: 38 · σήμερα κόπηκαν 0$/);
  for (const [name, facts] of Object.entries(after)) if (name !== 'Σπανάκι') expect(facts, `${name} did not move`).toBe(before[name]);
});

test('Σήμερα and the board never show a shortfall number or a total; the line names crops; held crops are named once («Δεν κόβονται»)', async ({ page }) => {
  await seasonDemo(page);
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('cut-today')).toBeVisible();
  const line = norm(await page.getByTestId('loads-line').innerText());
  expect(line).toBe('Για αύριο παραγγέλθηκαν: Άνηθος 1½ · Αντίδια 2 · Μαϊντανός 14 · Ρόκα 10½ · Σπανάκι 20');   // rk-1: names up to five crops (A–Z), each with ITS OWN ordered count (before: two and «και 3 ακόμα»); never a total
  expect(line).not.toMatch(SHORTFALL);
  expect(line).not.toMatch(/\d+(,\d)? κλούβες/);                              // no «48 κλούβες» total
  expect(await page.locator('main').innerText()).not.toMatch(SHORTFALL);
  await page.getByTestId('loads-line').click();
  const sheet = page.getByTestId('sheet-loads');
  await expect(sheet.getByTestId('tomorrow-row').first()).toBeVisible();
  expect(await sheet.innerText()).not.toMatch(SHORTFALL);
  await expect(sheet.getByTestId('loads-nocut')).toHaveText('Δεν κόβονται: Αντίδια, Ρόκα');   // all plantings held or unknown (Σπανάκι has a free one, so it is not named)
});

test('today\'s loads that are not marked are said in one line, and it goes away when they are all marked', async ({ page }) => {
  await seasonDemo(page);
  await openOrders(page);
  const board = page.getByTestId('loads-panel');
  await expect(board.getByTestId('loads-unmarked'), 'tomorrow: nothing to say about today').toHaveCount(0);
  await board.getByTestId('loads-day-today').click();
  await expect(board.getByTestId('loads-unmarked')).toHaveText(/^Φορτώσεις σήμερα που δεν έχουν σημειωθεί: \d+$/);
  const n = Number((await board.getByTestId('loads-unmarked').innerText()).replace(/\D/g, ''));
  await board.getByTestId('tomorrow-open').filter({ hasText: 'Σπανάκι' }).click();
  const loaded = page.getByTestId('tomorrow-sheet').getByTestId('tomorrow-loaded').first();
  await loaded.click();
  await expect(loaded).toContainText('Φορτώθηκε');
  await page.getByTestId('tomorrow-sheet').getByTestId('sheet-close').click();
  await expect(board.getByTestId('loads-unmarked')).toHaveText(`Φορτώσεις σήμερα που δεν έχουν σημειωθεί: ${n - 1}`);
});
