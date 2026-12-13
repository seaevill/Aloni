import { expect, test } from '@playwright/test';
import { setup, closeHistory } from './helpers/farm';
import { iphone } from './helpers/iphone';

// lp-13: Back with the «+» menu open closes the menu (the app stays); an untouched «Νέος ψεκασμός» form does not ask «Να φύγω χωρίς αποθήκευση;»; a form with a field chosen still asks.
test('Back closes the open «+» menu and the app stays on Σήμερα', async ({ page }) => {
  const errors = await iphone(page);
  await setup(page, true);
  await closeHistory(page);
  await page.getByTestId('quick-open').click();
  await expect(page.getByTestId('quick-menu')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('quick-menu')).toHaveCount(0);
  await expect(page.getByTestId('quick-open')).toBeVisible();
  expect(page.url()).toContain('#/own/today');
  expect(errors).toEqual([]);
});

test('a spray form opened from «+» with nothing filled in closes on Back without asking', async ({ page }) => {
  const errors = await iphone(page);
  await setup(page, true);
  await closeHistory(page);
  await page.getByTestId('quick-open').click();
  await page.getByTestId('quick-spray').click();
  await expect(page.getByTestId('spray-save')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('leave-ask')).toHaveCount(0);
  await expect(page.getByTestId('spray-save')).toHaveCount(0);
  await expect(page.getByTestId('quick-open')).toBeVisible();
  expect(errors).toEqual([]);
});

test('escape attempt: the same form with a field chosen still asks before Back leaves it', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await closeHistory(page);
  await page.getByTestId('quick-open').click();
  await page.getByTestId('quick-spray').click();
  await page.getByRole('button', { name: 'Σπανάκι · Κάτω Κάμπος' }).click();
  await page.goBack();
  await expect(page.getByTestId('leave-ask')).toBeVisible();
  await page.getByTestId('leave-stay').click();
  await expect(page.getByTestId('spray-save')).toBeVisible();
});
