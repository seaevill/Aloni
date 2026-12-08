import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { openWho } from './helpers/who';
import { loadDemoAndSettle } from './helpers/demo';
import { tapSettled } from './helpers/settle';

// dv-9, Σήμερα 4/5: the Εργασίες block. Late and today's jobs are cards; tomorrow and later are ONE row «Αύριο N · Αργότερα N ›» that opens the jobs sheet; «+ Ανάθεση» sits in the block header;
// the jobs done today and the records made today are ONE list under ONE heading; «Όλο το ιστορικό ›» is the last row. Nothing is lost: every open job opens from the jobs sheet with one tap.
test.use({ viewport: { width: 375, height: 812 } });

async function seasonDemo(page: Page): Promise<void> {
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('cut-today')).toBeVisible();
  await expect(page.getByTestId('tasks-counts')).toBeVisible();
}
const top = async (page: Page, id: string): Promise<number> => (await page.getByTestId(id).first().boundingBox())!.y + (await page.evaluate(() => scrollY));

test('late and today are cards; tomorrow and later are no longer groups on Σήμερα but one row with both counts', async ({ page }) => {
  await seasonDemo(page);
  await expect(page.getByTestId('jobs-overdue')).toBeVisible();
  expect(await page.locator('[data-testid="jobs-overdue"] [data-testid="job-planned"]').count()).toBeGreaterThan(0);
  await expect(page.getByTestId('jobs-tomorrow')).toHaveCount(0);
  await expect(page.getByTestId('jobs-later')).toHaveCount(0);
  const line = page.getByTestId('tasks-counts');
  await expect(line).toHaveText(/^Αύριο \d+ · Αργότερα \d+$/);
  await expect(line.locator('.chev')).toHaveCount(1);
  expect((await line.boundingBox())!.height, 'the row is a real tap target').toBeGreaterThanOrEqual(56);
});

test('«+ Ανάθεση» is in the block header, next to «Εργασίες», 56 px high, and still opens the job form', async ({ page }) => {
  await seasonDemo(page);
  const head = page.getByTestId('jobs-head');
  await expect(head.getByRole('heading', { name: 'Εργασίες' })).toBeVisible();
  const add = head.getByTestId('job-open');
  await expect(add).toHaveText('+ Ανάθεση');
  expect((await add.boundingBox())!.height).toBeGreaterThanOrEqual(56);
  expect(await page.getByTestId('job-open').count(), 'one «+ Ανάθεση» only').toBe(1);
  await add.click();
  await expect(page.getByTestId('job-save')).toBeVisible();
});

test('one «Τι έγινε σήμερα» heading: the jobs done and the records made today share one list; «Σήμερα έγιναν» is gone', async ({ page }) => {
  await seasonDemo(page);
  const main = page.locator('main');
  await expect(main.getByRole('heading', { name: 'Τι έγινε σήμερα' })).toHaveCount(1);
  expect(await main.innerText()).not.toContain('Σήμερα έγιναν');
  const list = page.getByTestId('today-who');
  await expect(list.getByRole('heading', { name: 'Τι έγινε σήμερα' })).toHaveCount(1);
  await openWho(page);   // dl-1: the rows sit behind «Αναλυτικά»
  expect(await list.getByTestId('today-done-row').count(), 'the record made today is inside the one list').toBeGreaterThan(0);
  expect(await list.getByTestId('job-done-today').count(), 'hata-56: the closed job and its record are one event: the job has no second row').toBe(0);   // a done job WITHOUT a record still gets its row (unit test)
});

test('«Όλο το ιστορικό ›» is the last row of the screen, below the jobs block', async ({ page }) => {
  await seasonDemo(page);
  const h = page.getByTestId('history-open');
  await expect(h).toContainText('Όλο το ιστορικό');
  await expect(h.locator('.chev')).toHaveCount(1);
  expect(await top(page, 'history-open')).toBeGreaterThan(await top(page, 'today-who'));
  expect(await top(page, 'today-who')).toBeGreaterThan(await top(page, 'tasks-counts'));
  expect(await top(page, 'tasks-counts')).toBeGreaterThan(await top(page, 'jobs-head'));
  await h.click();
  await expect(page.getByTestId('history-open')).toHaveCount(0);   // the history screen replaces Σήμερα (the back button returns)
});

test('no function lost: every open job (late, today, tomorrow, later) opens from the jobs sheet with ONE tap', async ({ page }) => {
  await seasonDemo(page);
  await tapSettled(page, 'tasks-counts');
  const sheet = page.getByTestId('sheet-jobs');
  await expect(sheet).toBeVisible();
  const rows = sheet.getByTestId('job-row');
  await expect(rows.first()).toBeVisible();
  const n = await rows.count();
  expect(n, 'the Demo season has late, tomorrow and later jobs').toBeGreaterThanOrEqual(4);
  for (let i = 0; i < n; i++) {
    await rows.nth(i).click();
    await expect(page.getByTestId('sheet-job')).toBeVisible();
    await page.getByTestId('sheet-close').click();   // one sheet at a time: close the job, open the jobs sheet again from Σήμερα
    await tapSettled(page, 'tasks-counts');
    await expect(rows.first()).toBeVisible();
    expect(await rows.count(), 'the same jobs are listed again').toBe(n);
  }
});
