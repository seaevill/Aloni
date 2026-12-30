import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup, closeHistory } from './helpers/farm';
import { openWorkerView } from './helpers/tabs';
import { boxAtRest } from './helpers/settle';

// Harvest: «+5» and «+10» next to «+1» so 40 crates are not 40 taps; the typed value, the cutter, the unit and every block stay as they were.
test('owner harvest form: +1, +5, +10 add exactly; the record keeps the total', async ({ page }) => {
  const errors = await iphone(page);
  await setup(page, true);
  await closeHistory(page);
  await page.getByTestId('harvest-open').click();
  await page.getByTestId('harvest-chip').filter({ hasText: 'Σπανάκι' }).first().click();
  await page.getByTestId('harvest-more10').click();
  await page.getByTestId('harvest-more10').click();
  await page.getByTestId('harvest-more5').click();
  await page.getByTestId('harvest-more').click();
  await expect(page.getByTestId('harvest-crates')).toHaveValue('26');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  for (const id of ['harvest-more', 'harvest-more5', 'harvest-more10']) expect((await boxAtRest(page.getByTestId(id))).height, id).toBeGreaterThanOrEqual(56);
  await page.getByTestId('harvest-cutby-option').first().click();
  await page.getByTestId('harvest-save').click();
  await expect(page.getByTestId('harvest-saved')).toBeVisible();
  expect(errors).toEqual([]);
});

test('worker harvest counter (Demo worker view): the +5 and +10 buttons are 72 px tall and add to the big number', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openWorkerView(page);
  await page.getByTestId('worker-tab-harvest').click();
  for (const id of ['harvest-more', 'harvest-more5', 'harvest-more10']) expect((await page.getByTestId(id).boundingBox())!.height, id).toBeGreaterThanOrEqual(72);
  await page.getByTestId('harvest-more10').click();
  await page.getByTestId('harvest-more5').click();
  await page.getByTestId('harvest-more').click();
  await expect(page.getByTestId('harvest-count')).toHaveText('16');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

// ev-48 (U22): the owner's and the worker's harvest forms use ONE counter component: the same four buttons with the same texts, names and size, the same caption; only the number differs (typed for the owner, shown for the worker).
test('owner and worker harvest forms share one counter: same buttons, names, sizes and caption; −1 never goes below 1', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  const read = () => page.evaluate(() => {
    const rows = ['harvest-less', 'harvest-more', 'harvest-more5', 'harvest-more10'].map((id) => { const b = document.querySelector(`[data-testid="${id}"]`) as HTMLElement; return { id, text: b.textContent, label: b.getAttribute('aria-label'), height: Math.round(b.getBoundingClientRect().height), row: b.parentElement?.className }; });
    return { rows, caption: document.querySelector('.counter .caption, .counter ~ p.caption')?.textContent ?? '' };
  });
  await page.getByTestId('harvest-open').click();
  const owner = await read();
  await page.getByTestId('harvest-chip').filter({ hasText: 'Σπανάκι' }).first().click();
  await page.getByTestId('harvest-less').click();
  await expect(page.getByTestId('harvest-crates'), 'from empty, −1 stays empty').toHaveValue('');
  await page.getByTestId('harvest-more5').click();
  await page.getByTestId('harvest-less').click();
  await expect(page.getByTestId('harvest-crates')).toHaveValue('4');
  await page.getByTestId('appbar-back').click();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openWorkerView(page);
  await page.getByTestId('worker-tab-harvest').click();
  const worker = await read();
  expect(worker, 'the worker\'s counter is the owner\'s counter').toEqual(owner);
  expect(owner.caption).not.toBe('');
  expect(owner.rows.every((r) => r.height >= 72), 'every button is at least 72 px tall on both').toBe(true);
  await page.getByTestId('harvest-less').click();
  await expect(page.getByTestId('harvest-count'), 'the worker\'s −1 stays at 0, never negative').toHaveText('0');
});
