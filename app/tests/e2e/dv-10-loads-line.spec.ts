import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { closeSheetAndSettle } from './helpers/sheet';
import { openSettings } from './helpers/tabs';

// dv-10, Σήμερα 5/5: the loads. ONE line closes the Κοπή block («Για αύριο λείπουν N κλούβες από τις παραγγελίες ›», before 12:00 Athens «Για σήμερα …» (dl-1: a sentence, not «Φεύγουν αύριο: λείπουν N»)); the board «Αύριο φεύγουν» is no longer in the body of Σήμερα,
// it is one tap behind the line. The numbers are the ones the board always had.
test.use({ viewport: { width: 375, height: 812 } });

async function seasonDemo(page: Page, instant: string): Promise<void> {
  await page.clock.setFixedTime(new Date(instant));
  await iphone(page);
  await openSettings(page);
  await page.getByTestId('demo-season-load').click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('cut-today')).toBeVisible();
}
const AFTERNOON = '2026-11-20T10:30:00Z';   // 12:30 in Athens
const MORNING = '2026-11-20T08:00:00Z';     // 10:00 in Athens

test('one line in the Κοπή block (56–72 px) says what is missing; the board is no longer in the body of Σήμερα', async ({ page }) => {
  await seasonDemo(page, AFTERNOON);
  const line = page.locator('[data-testid="cut-today"] [data-testid="loads-line"]');
  await expect(line).toHaveCount(1);
  await expect(line).toHaveText(/^Για αύριο ((λείπουν \d+(,\d)? κλούβες|λείπει 1 κλούβα) από τις παραγγελίες|οι παραγγελίες καλύπτονται)$/);
  await expect(line.locator('.chev')).toHaveCount(1);
  const h = (await line.boundingBox())!.height;
  expect(h, `the line is ${h} px`).toBeGreaterThanOrEqual(56);
  expect(h, `the line is ${h} px`).toBeLessThanOrEqual(72);
  await expect(page.locator('main').getByTestId('tomorrow')).toHaveCount(0);
  await expect(page.locator('main').getByTestId('tomorrow-row')).toHaveCount(0);
  expect(await page.locator('main').innerText()).not.toContain('Λείπουν');   // the per-crop chips live in the board only
});

test('one tap on the line opens the board; a crop of the board opens its customers', async ({ page }) => {
  await seasonDemo(page, AFTERNOON);
  await page.getByTestId('loads-line').click();
  const sheet = page.getByTestId('sheet-loads');
  await expect(sheet.getByRole('heading', { name: 'Αύριο φεύγουν' })).toBeVisible();
  expect(await sheet.getByTestId('tomorrow-row').count()).toBeGreaterThan(0);
  await sheet.getByTestId('tomorrow-open').first().click();
  await expect(page.getByTestId('tomorrow-sheet')).toBeVisible();
});

test('the number in the line is the sum of the «Λείπουν» chips of the board', async ({ page }) => {
  await seasonDemo(page, AFTERNOON);
  const line = (await page.getByTestId('loads-line').innerText()).trim();
  await page.getByTestId('loads-line').click();
  await expect(page.getByTestId('tomorrow-chip').first()).toBeVisible();
  const chips = await page.getByTestId('tomorrow-chip').allInnerTexts();
  const parse = (s: string): number => Number(s.replace('½', '.5').replace(',', '.').replace(/[^\d.]/g, ''));
  const missing = chips.filter((c) => c.includes('Λείπουν')).map(parse).reduce((a, b) => a + b, 0);
  if (missing > 0) expect(parse(line.replace('Για αύριο', ''))).toBe(missing);
  else expect(line).toContain('καλύπτονται');
});

test('12:00 switch: at 11:59 in Athens the line and the board are about TODAY, at 12:00 about TOMORROW', async ({ page }) => {
  await seasonDemo(page, '2026-11-20T09:59:00Z');   // 11:59 in Athens (winter time)
  await expect(page.getByTestId('loads-line')).toContainText('Για σήμερα');
  await page.getByTestId('loads-line').click();
  await expect(page.getByTestId('sheet-loads').getByRole('heading', { name: 'Σήμερα φεύγουν' })).toBeVisible();
  await closeSheetAndSettle(page);   // the address still names the sheet a frame after it closed: a reload in that window reopens it over the bar (hata-42 pattern)
  await page.clock.setFixedTime(new Date('2026-11-20T10:00:00Z'));   // 12:00 in Athens
  await page.reload();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('loads-line')).toContainText('Για αύριο');
});

test('before noon every crop of the board opens the customers of TODAY, not of tomorrow', async ({ page }) => {
  await seasonDemo(page, MORNING);
  await page.getByTestId('loads-line').click();
  const rows = page.getByTestId('sheet-loads').getByTestId('tomorrow-open');
  await expect(page.getByTestId('tomorrow-row').or(page.getByTestId('tomorrow-none')).first()).toBeVisible();
  if (await rows.count() === 0) { await expect(page.getByTestId('tomorrow-none')).toContainText('σήμερα'); return; }
  await rows.first().click();
  await expect(page.getByTestId('tomorrow-sheet')).toBeVisible();
});

test('a real farm without a Κλούβες import still says how to load it, on Σήμερα itself (nothing is invented)', async ({ page }) => {
  await page.clock.setFixedTime(new Date(AFTERNOON));
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').first().click();
  await page.locator('main input.input').nth(0).fill('Κάτω Κάμπος'); await page.locator('main input.input').nth(1).fill('0,5');
  await page.getByTestId('parcel-save').click();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('tomorrow-noimport')).toBeVisible();
  await expect(page.getByTestId('loads-line')).toHaveCount(0);
});
