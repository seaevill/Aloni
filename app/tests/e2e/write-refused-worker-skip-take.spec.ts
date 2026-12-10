import { expect, test, type Page } from '@playwright/test';
import { installClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { REFUSE_WRITE, refuseWrite, rowsOf } from './helpers/refuse-write';
import { openWorkerView } from './helpers/tabs';

// hata-143e (rest of the worker screens): «Ο ψεκασμός δεν έγινε» (confirmSkip) had no `useSubmit`, so a refused write was an uncaught rejection and the open form said nothing; «Το αναλαμβάνω» (take) was the same.
// Now both write first, say so (the existing «Κάτι πήγε στραβά. Δοκιμάστε ξανά.»), keep the form / the board as it was, and a second tap cannot write twice.
// The refusal comes from the test side only (no app hook): only the puts of one `settings` key or one object store; reads and every other write stay open. A resilience test is never retried.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

async function demoWorker(page: Page): Promise<string[]> {
  await page.addInitScript(REFUSE_WRITE);
  await installClock(page);
  const errors = await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openWorkerView(page);
  await expect(page.getByTestId('worker-app')).toBeVisible();
  await expect(page.getByTestId('worker-job').first()).toBeVisible();                // q-2p: the screen is up before its nine reads have answered; the cards are drawn only after (q-2g), so count them only once the first one is there
  return errors;
}
async function leave(page: Page, errors: string[]): Promise<void> { await page.goto('about:blank'); expect(errors).toEqual([]); }
const skipped = async (page: Page) => (await rowsOf<{ status?: string; deleted_at?: unknown }>(page, 'jobs')).filter((j) => j.status === 'skipped' && !j.deleted_at).length;

test('worker «not done»: a refused write keeps the reason form open, says so, hides no job and records nothing; a double tap on the next try records exactly one', async ({ page }) => {
  const errors = await demoWorker(page);
  const cards = await page.getByTestId('worker-job').count();
  expect(cards).toBeGreaterThan(0);
  const before = await skipped(page);
  await page.getByTestId('job-skip').first().click();
  await refuseWrite(page, { store: 'settings', keyPrefix: 'held_action:' });
  await page.getByTestId('skip-rain').click();
  await expect(page.getByTestId('save-failed')).toBeVisible();                       // on main: an uncaught rejection and no message
  await expect(page.getByTestId('skip-rain')).toBeVisible();                         // the form is still open
  await expect(page.getByTestId('worker-job')).toHaveCount(cards);
  await expect(page.getByTestId('toast')).toHaveCount(0);
  await refuseWrite(page, undefined);
  await page.getByTestId('skip-rain').dblclick();                                    // the control step: the next tap writes, and a double tap writes once
  await expect(page.getByTestId('toast')).toBeVisible();
  await expect(page.getByTestId('save-failed')).toHaveCount(0);
  await expect(page.getByTestId('worker-job')).toHaveCount(cards - 1);
  await page.clock.fastForward(10500);
  await expect.poll(() => skipped(page)).toBe(before + 1);
  await leave(page, errors);
});

test('worker board «Το αναλαμβάνω»: a refused write says so, the job stays on the board and is not mine; a double tap on the next try takes it once', async ({ page }) => {
  const errors = await demoWorker(page);
  const board = page.getByTestId('worker-free-job');
  await expect(board).toHaveCount(1);
  const mine = await page.getByTestId('worker-job').count();
  const owned = async () => (await rowsOf<{ worker_id?: string }>(page, 'jobs')).filter((j) => j.worker_id).length;
  const ownedBefore = await owned();
  await refuseWrite(page, { store: 'jobs' });
  await page.getByTestId('worker-take').click();
  await expect(page.getByTestId('save-failed')).toBeVisible();                       // on main: an uncaught rejection and nothing said
  await expect(board).toHaveCount(1);
  await expect(page.getByTestId('worker-job')).toHaveCount(mine);
  expect(await owned()).toBe(ownedBefore);
  await refuseWrite(page, undefined);
  await page.getByTestId('worker-take').dblclick();                                  // the control step
  await expect(board).toHaveCount(0);
  await expect(page.getByTestId('worker-job')).toHaveCount(mine + 1);
  await expect(page.getByTestId('save-failed')).toHaveCount(0);
  expect(await owned()).toBe(ownedBefore + 1);
  await leave(page, errors);
});
