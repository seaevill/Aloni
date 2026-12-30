import { expect, test } from '@playwright/test';
import { installClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';
import { openWorkerView } from './helpers/tabs';
import { boxAtRest } from './helpers/settle';

/** «YYYY-MM-DDTHH:mm» minus some minutes, on the same wall clock (the tests run away from the clock changes). */
const minus = (local: string, minutes: number) => new Date(Date.parse(`${local}:00Z`) - minutes * 60000).toISOString().slice(0, 16);

test('owner spray form: start chips are never pre-selected; a tap counts back from the end time; the box still takes another time', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await page.getByTestId('spray-open').click();
  const chips = page.getByTestId('start-chips');
  await expect(page.getByTestId('spray-start')).toHaveValue('');                         // no default
  await expect(chips.locator('button[aria-pressed="true"]')).toHaveCount(0);
  await expect(chips.locator('button')).toHaveText(['πριν από 30 λεπτά', 'πριν από 1 ώρα', 'πριν από 2 ώρες', 'πριν από 3 ώρες']);
  const end = await page.getByTestId('spray-time').inputValue();
  await chips.getByRole('button', { name: 'πριν από 2 ώρες' }).click();
  await expect(page.getByTestId('spray-start')).toHaveValue(minus(end, 120));
  await expect(chips.locator('button[aria-pressed="true"]')).toHaveText('πριν από 2 ώρες');
  await page.getByTestId('spray-start').fill(minus(end, 45));                           // any other time still works, and no chip claims it
  await expect(chips.locator('button[aria-pressed="true"]')).toHaveCount(0);
  await page.getByTestId('spray-time').fill('');                                          // no end time: the chips refuse to invent a start
  await page.getByTestId('spray-start').fill('');
  await expect(chips.locator('button:not([disabled])')).toHaveCount(0);
  await expect(page.getByTestId('spray-start')).toHaveValue('');
});

test('worker «Έγινε»: start chips on 72 px buttons, empty until tapped', async ({ page }) => {
  await installClock(page);
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  // the demo's older sprays have unknown waiting periods and keep «Έγινε» closed: clear them, as worker-view.spec does
  await page.evaluate(() => new Promise<void>((done) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const tx = r.result.transaction(['job_spray'], 'readwrite'); tx.objectStore('job_spray').clear(); tx.oncomplete = () => done(); }; }));
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openWorkerView(page);
  await page.getByTestId('worker-job').first().getByTestId('job-done').click();
  const chips = page.getByTestId('start-chips');
  await expect(page.getByTestId('worker-start')).toHaveValue('');
  await expect(chips.locator('button[aria-pressed="true"]')).toHaveCount(0);
  await chips.getByRole('button', { name: 'πριν από 1 ώρα' }).click();
  const start = await page.getByTestId('worker-start').inputValue();
  expect(start).not.toBe('');
  await expect(chips.locator('button[aria-pressed="true"]')).toHaveText('πριν από 1 ώρα');
  for (const b of await chips.locator('button').all()) expect((await boxAtRest(b)).height).toBeGreaterThanOrEqual(72);
});
