import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { REFUSE_WRITE, REFUSE_READ_AFTER_WRITE, armReadAfterWrite, readAfterWriteState, refuseWrite, rowsOf } from './helpers/refuse-write';

// hata-143k (part 2). (1) A write that LANDED must never be reported as failed: Ταμείο saved the row, then its re-read was refused, and the toast said «Κάτι πήγε στραβά» (a retry is then a duplicate id, so the person
// believed the restore never happened). (2) The same undo cannot add a restoring row twice, and cannot report a landed write as failed. (3) The Demo-removal undo says it failed on the toast, not only on Άλλα → Ρυθμίσεις.
// (4) Two settings forms (Info, Ρυθμίσεις) said nothing when the phone refused the write. The refusals come from the test side only (no app hook); a resilience test is never retried.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

const SAID = 'Κάτι πήγε στραβά. Δοκιμάστε ξανά.';
const toast = (page: Page) => page.getByTestId('toast');
const undoBtn = (page: Page) => toast(page).getByRole('button', { name: 'Αναίρεση' });
const moneyRows = async (page: Page) => ((await rowsOf<{ key: string; value: unknown[] }>(page, 'settings')).find((r) => r.key.startsWith('money:'))?.value ?? []).length;

/** The Demo farm is up, Ταμείο is open, one entry is cancelled and its «Αναίρεση» toast is showing. */
async function cancelledEntry(page: Page): Promise<{ net: ReturnType<Page['getByTestId']>; rows0: number }> {
  await page.addInitScript(REFUSE_WRITE); await page.addInitScript(REFUSE_READ_AFTER_WRITE);
  await page.clock.setFixedTime(new Date('2026-11-16T10:00:00Z'));
  const errors = await iphone(page);
  expect(errors).toEqual([]);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-money').click();
  const net = page.getByTestId('money-total').locator('.ds-bignum-value');
  await expect(net).toHaveText('292,60 €');
  const rows0 = await moneyRows(page);
  await page.getByTestId('money-entry').first().click();
  await page.getByTestId('money-cancel').click();
  await expect(net).not.toHaveText('292,60 €');
  expect(await moneyRows(page)).toBe(rows0 + 1);
  return { net, rows0 };
}

test('Ταμείο: the restoring row is stored but its re-read is refused: the toast does NOT say it failed, the screen shows the restored total, one restoring row', async ({ page }) => {
  const { net, rows0 } = await cancelledEntry(page);
  await armReadAfterWrite(page, { store: 'settings', keyPrefix: 'money:' });
  await undoBtn(page).click();
  await expect.poll(() => readAfterWriteState(page)).toBe('refused');            // control: the write landed and the read really was refused
  await expect(net).toHaveText('292,60 €');                                       // what is shown matches what is stored
  expect(await moneyRows(page)).toBe(rows0 + 2);                                  // one voiding row + one restoring row
  expect(await page.getByTestId('toast-failed').count()).toBe(0);                // read now, not retried: a failed toast would simply expire after 5 s and a retrying check would pass
  await expect(page.getByTestId('toast')).toHaveCount(0);
});

test('Ταμείο: a double tap on «Αναίρεση» adds ONE restoring row and says nothing failed (the landed write is never reported as failed)', async ({ page }) => {
  const { net, rows0 } = await cancelledEntry(page);
  await undoBtn(page).evaluate((el) => { (el as HTMLElement).click(); (el as HTMLElement).click(); });   // both taps arrive before the screen is redrawn
  await expect(net).toHaveText('292,60 €');
  await expect.poll(() => moneyRows(page)).toBe(rows0 + 2);
  await page.waitForTimeout(1500);                                               // a negative check needs a window: the rejected second tap showed its failed toast ~1 s after the tap
  expect(await moneyRows(page)).toBe(rows0 + 2);
  expect(await page.getByTestId('toast-failed').count()).toBe(0);                // read now, not retried (a failed toast expires after 5 s)
});

test('Ταμείο: the «Αναίρεση» in the cancelled list stores the row, its re-read is refused: no «something went wrong», the total is restored', async ({ page }) => {
  const { net, rows0 } = await cancelledEntry(page);
  await page.getByTestId('money-cancelled').locator('summary').click();
  await armReadAfterWrite(page, { store: 'settings', keyPrefix: 'money:' });
  await page.getByTestId('money-restore').click();
  await expect.poll(() => readAfterWriteState(page)).toBe('refused');
  await expect(net).toHaveText('292,60 €');
  expect(await moneyRows(page)).toBe(rows0 + 2);
  await expect(page.getByTestId('save-failed')).toHaveCount(0);
});

test('Demo removal: a refused «Αναίρεση» comes back as the toast «Κάτι πήγε στραβά…» (not only on Ρυθμίσεις); the Demo stays removed; the next tap loads it once; the failed toast is read once', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await openSettings(page);
  await page.getByRole('button', { name: 'Διαγραφή επίδειξης' }).click();
  await expect(toast(page)).toContainText('Η επίδειξη διαγράφηκε.');
  await expect(page.getByTestId('toast-live')).toHaveText('Η επίδειξη διαγράφηκε.');
  await refuseWrite(page, { store: 'farms' });
  await undoBtn(page).click();
  await expect(page.getByTestId('toast-failed')).toHaveText(SAID);
  expect(await page.getByTestId('toast-live').textContent()).toBe('');            // the alert is read once, not twice (read now, not retried: the toast expires after 5 s)
  await expect(page.getByTestId('demo-banner')).toHaveCount(0);
  expect((await rowsOf<{ id: string }>(page, 'farms')).filter((f) => f.id.startsWith('demo')).length).toBe(0);
  await refuseWrite(page, undefined);
  await undoBtn(page).click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await expect(page.getByTestId('toast-failed')).toHaveCount(0);
  await page.goto('about:blank'); expect(errors).toEqual([]);
});

test('Info: a refused «Αποθήκευση» of the controller says so and no «Αποθηκεύτηκε»; the next tap saves', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-info').click();
  await page.getByLabel('Ονοματεπώνυμο').fill('Γιώργος Δοκιμαστικός');
  await refuseWrite(page, { store: 'settings', keyPrefix: 'controller' });
  await page.getByRole('button', { name: 'Αποθήκευση' }).click();
  await expect(page.getByTestId('save-failed')).toHaveText(SAID);
  await expect(page.getByText('Αποθηκεύτηκε.')).toHaveCount(0);
  expect((await rowsOf<{ key: string }>(page, 'settings')).filter((r) => r.key === 'controller')).toHaveLength(0);
  await refuseWrite(page, undefined);
  await page.getByRole('button', { name: 'Αποθήκευση' }).click();
  await expect(page.getByText('Αποθηκεύτηκε.')).toBeVisible();
  await expect(page.getByTestId('save-failed')).toHaveCount(0);
  await page.goto('about:blank'); expect(errors).toEqual([]);
});

test('Ρυθμίσεις: a refused save of the «soon» days says so, never «saved»; the next tap saves', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await openSettings(page);
  await page.getByTestId('soon-days').fill('30');
  await refuseWrite(page, { store: 'settings', keyPrefix: 'soon_days' });
  await page.getByRole('button', { name: 'Αποθήκευση' }).last().click();
  await expect(page.getByTestId('save-failed')).toHaveText(SAID);
  await expect(page.getByTestId('settings-saved')).toHaveCount(0);
  await refuseWrite(page, undefined);
  await page.getByRole('button', { name: 'Αποθήκευση' }).last().click();
  await expect(page.getByTestId('settings-saved')).toBeVisible();
  await expect(page.getByTestId('save-failed')).toHaveCount(0);
  await page.goto('about:blank'); expect(errors).toEqual([]);
});
