import { expect, test, type Page } from '@playwright/test';
import { athensDateTime, TEST_NOW } from '../helpers/clock';
import { fixClock, installClock } from './helpers/clock';
import { setup } from './helpers/farm';
import { iphone } from './helpers/iphone';
import { REFUSE_WRITE, refuseWrite, rowsOf } from './helpers/refuse-write';
import { goTab, openOrders, openSettings, openWorkerView } from './helpers/tabs';

// hata-143c (class c, the rest of the list): the screen changed BEFORE the write, so a refused write lost what the person did without a word. The worker's observation was the worst: the form was cleared first and then
// `holdAction` was refused, so the note, the kind and the photo were gone. Now each one is changed only after the write, and a refusal keeps what was typed and says so (the existing «Κάτι πήγε στραβά. Δοκιμάστε ξανά.»).
// The refusal comes from the test side only (no app hook): only the puts of one `settings` key or one object store; reads and every other write stay open. A resilience test is never retried.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

async function leave(page: Page, errors: string[]): Promise<void> { await page.goto('about:blank'); expect(errors).toEqual([]); }

test('worker observation: a refused write keeps the field, the kind and the note, says so and saves nothing; the next tap saves exactly one', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  await installClock(page);
  const errors = await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openWorkerView(page);
  await page.getByTestId('worker-tab-observe').click();
  await page.getByRole('button', { name: 'Κάτω Κάμπος' }).click();
  await page.getByTestId('kind-pest').click();
  await page.getByTestId('worker-app').getByRole('textbox').fill('κίτρινα φύλλα στη γωνία');
  const before = (await rowsOf(page, 'observations')).length;
  await refuseWrite(page, { store: 'settings', keyPrefix: 'held_action:' });
  await page.getByTestId('observe-save').click();
  await expect(page.getByTestId('save-failed')).toBeVisible();
  await expect(page.getByTestId('worker-app').getByRole('textbox')).toHaveValue('κίτρινα φύλλα στη γωνία');   // on main the form was cleared before the write
  await expect(page.getByTestId('kind-pest')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Κάτω Κάμπος' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('toast')).toHaveCount(0);
  await expect(page.getByTestId('observe-save')).toBeEnabled();
  await refuseWrite(page, undefined);
  await page.getByTestId('observe-save').click();
  await expect(page.getByTestId('toast')).toBeVisible();
  await expect(page.getByTestId('worker-app').getByRole('textbox')).toHaveValue('');
  await expect(page.getByTestId('save-failed')).toHaveCount(0);
  await page.clock.fastForward(10500);
  await expect.poll(async () => (await rowsOf(page, 'observations')).length).toBe(before + 1);   // the control step: exactly one record
  await leave(page, errors);
});

const backup = (data: object) => ({ name: 'klouves-backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'klouves', at: TEST_NOW, data })) });

test('orders, crop matching: a refused write leaves the matching as it was (the select shows the stored one), says so, counts nothing new; the next choice saves and survives a reload', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  await fixClock(page);
  const errors = await iphone(page);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openOrders(page, 'klouves');
  const day = athensDateTime(Date.parse(TEST_NOW)).slice(0, 10);
  const cfg = { products: [{ id: 'p1', name: 'Σπανάκι' }, { id: 'p2', name: 'Κάτι άγνωστο' }], clients: [] };
  await page.getByTestId('orders-file').setInputFiles(backup({ 'klv.db.cfg': cfg, [`klv.db.day.${day}`]: { orders: { c1: { p1: 2.5, p2: 3 } } } }));
  await expect(page.getByTestId('orders-spinach-week')).toBeVisible();
  await page.getByTestId('orders-map').locator('summary').click();
  await refuseWrite(page, { store: 'settings', keyPrefix: 'klouves_cropmap:' });
  await page.getByTestId('orders-map-p2').selectOption('rocket');
  await expect(page.getByTestId('save-failed')).toBeVisible();
  await expect(page.getByTestId('orders-map-p2')).toHaveValue('');                    // on main the select and the week counted «rocket» at once, and after a reload it was gone
  await expect(page.getByTestId('orders-rocket-week')).toHaveCount(0);
  await refuseWrite(page, undefined);
  await page.getByTestId('orders-map-p2').selectOption('rocket');                     // the control step: the next choice saves
  await expect(page.getByTestId('orders-rocket-week')).toContainText('3');
  await expect(page.getByTestId('save-failed')).toHaveCount(0);
  await page.reload();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openOrders(page, 'klouves');
  await expect(page.getByTestId('orders-rocket-week')).toContainText('3');
  await leave(page, errors);
});

test('planting sheet, archive: a refused write keeps the sheet open, says so and the planting stays listed; the next tap archives it once', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await setup(page, false);
  await goTab(page, 'crops');
  await page.getByTestId('crop-open').first().click();
  const line = page.getByTestId('detail-planting');
  await line.click();
  const sheet = page.getByTestId('planting');
  await refuseWrite(page, { store: 'plantings' });
  await sheet.getByRole('button', { name: 'Αρχειοθέτηση' }).click();
  await expect(page.getByTestId('save-failed')).toBeVisible();
  await expect(sheet).toBeVisible();                                                   // on main the sheet closed first and nothing said the planting was still there
  await expect(page.getByTestId('toast')).toHaveCount(0);
  expect((await rowsOf<{ deleted_at?: string }>(page, 'plantings')).filter((r) => r.deleted_at)).toHaveLength(0);
  await refuseWrite(page, undefined);
  await sheet.getByRole('button', { name: 'Αρχειοθέτηση' }).click();
  await expect(page.getByTestId('toast')).toContainText('αρχειοθετήθηκε');
  await expect(sheet).toHaveCount(0);
  await expect(line).toHaveCount(0);
  expect((await rowsOf<{ deleted_at?: string }>(page, 'plantings')).filter((r) => r.deleted_at)).toHaveLength(1);
  await leave(page, errors);
});

test('notifications, quiet hours: a refused write is said, the rules do not claim «saved», what was typed stays in the field; the next change saves and survives a reload', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const errors = await iphone(page);
  await openSettings(page);
  const box = page.getByTestId('notifications');
  await refuseWrite(page, { store: 'settings', keyPrefix: 'notifications' });
  await box.getByTestId('quiet-from').fill('22:00');
  await expect(box.getByTestId('save-failed')).toBeVisible();
  await expect(page.getByTestId('notify-saved')).toHaveCount(0);
  await expect(box.getByTestId('quiet-from')).toHaveValue('22:00');
  await page.reload();
  await openSettings(page);
  await expect(page.getByTestId('quiet-from')).toHaveValue('21:00');                    // nothing was stored: the screen never claimed it was
  await refuseWrite(page, undefined);
  await page.getByTestId('quiet-from').fill('23:00');
  await expect(page.getByTestId('notify-saved')).toBeVisible();
  await expect(page.getByTestId('save-failed')).toHaveCount(0);
  await page.reload();
  await openSettings(page);
  await expect(page.getByTestId('quiet-from')).toHaveValue('23:00');
  await leave(page, errors);
});
