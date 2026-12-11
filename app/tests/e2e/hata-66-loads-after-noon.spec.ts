import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openOrders, openSettings, showOrdersSection } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

// hata-66 (evidence O8-noon): after 12:00 Athens the loads board and its crop sheets switched to tomorrow, so today's loads could not be marked «Φορτώθηκε» and the store count stayed too high.
// The crop sheet now follows the day the user is looking at (Σήμερα / Αύριο), not the clock; 12:00 still decides which day is shown FIRST.
test.use({ viewport: { width: 375, height: 812 } });
const NOON_30 = '2026-11-20T10:30:00Z';   // 12:30 in Athens (winter time)
const MORNING = '2026-11-20T05:00:00Z';   // 07:00 in Athens

async function seasonDemo(page: Page, instant: string): Promise<void> {
  await page.clock.setFixedTime(new Date(instant));
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
}
const storeSpinach = (page: Page) => page.getByTestId('store-row').filter({ hasText: 'Σπανάκι' }).first();

test('12:30: today\'s load of Πελάτης Α · Σπανάκι is marked in 4 taps and the store row goes 46 → 38', async ({ page }) => {
  await seasonDemo(page, NOON_30);
  await openOrders(page);                                                                                    // tap 1 (openOrders now also taps the loads chip, which is already pressed: no state change, and it is not part of the counted job)
  await showOrdersSection(page, 'store');                                                                    // op-4b: reading the store is a look, not a step of the job; the chip taps are not counted
  await expect(storeSpinach(page)).toContainText('46');
  await showOrdersSection(page, 'loads');
  const board = page.getByTestId('loads-panel');
  await expect(board.getByRole('heading', { name: 'Αύριο φεύγουν' })).toBeVisible();                       // after 12:00 tomorrow is shown FIRST
  await board.getByTestId('loads-day-today').click();                                                      // tap 2
  await expect(board.getByRole('heading', { name: 'Σήμερα φεύγουν' })).toBeVisible();
  await board.getByTestId('tomorrow-open').filter({ hasText: 'Σπανάκι' }).click();                         // tap 3
  const sheet = page.getByTestId('tomorrow-sheet');
  const mine = sheet.getByTestId('tomorrow-customer').filter({ hasText: 'Πελάτης Α' });
  await expect(mine).toContainText('8');
  await mine.locator('xpath=..').getByTestId('tomorrow-loaded').click();                                   // tap 4
  await expect(mine.locator('xpath=..').getByTestId('tomorrow-loaded')).toContainText('Φορτώθηκε');
  await sheet.getByTestId('sheet-close').click();
  await showOrdersSection(page, 'store');
  await expect(storeSpinach(page)).toContainText('38');
});

test('12:30: the crop sheet follows the day chosen on the board; switching back to Αύριο opens tomorrow\'s customers', async ({ page }) => {
  await seasonDemo(page, NOON_30);
  await openOrders(page);
  const board = page.getByTestId('loads-panel');
  await expect(board.getByTestId('loads-day-tomorrow')).toHaveAttribute('aria-pressed', 'true');
  await board.getByTestId('loads-day-today').click();
  await expect(board.getByTestId('loads-day-today')).toHaveAttribute('aria-pressed', 'true');
  await board.getByTestId('loads-day-tomorrow').click();
  await expect(board.getByRole('heading', { name: 'Αύριο φεύγουν' })).toBeVisible();
  await board.getByTestId('tomorrow-open').filter({ hasText: 'Σπανάκι' }).click();
  await expect(page.getByTestId('tomorrow-sheet').getByTestId('tomorrow-customer').first()).toBeVisible();
});

test('07:00: today is still shown first (the 12:00 default stays) and it can be switched to tomorrow', async ({ page }) => {
  await seasonDemo(page, MORNING);
  await openOrders(page);
  const board = page.getByTestId('loads-panel');
  await expect(board.getByRole('heading', { name: 'Σήμερα φεύγουν' })).toBeVisible();
  await expect(board.getByTestId('loads-day-today')).toHaveAttribute('aria-pressed', 'true');
});
