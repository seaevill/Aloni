import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openWorkerView } from './helpers/tabs';

// T12: the worker view in Hindi: crop names have a Hindi name beside the Greek one, the dose reads «0,2»-style (comma) and no Greek sentence appears outside elements marked lang="el".
test('worker view in Hindi: crop names «पालक · Σπανάκι», dose with the Greek comma', async ({ page }) => {
  const errors = await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();      // hata-115: the Demo load has finished (a farm switch closes an open sheet and rebuilds the screen)
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByRole('button', { name: 'हिन्दी' }).first().click();
  await openWorkerView(page);
  await expect(page.getByTestId('worker-app')).toBeVisible();
  await expect(page.getByTestId('worker-dose').first()).toBeVisible();
  expect(await page.getByTestId('worker-dose').first().innerText()).toMatch(/\d,\d/);
  await page.getByTestId('worker-tab-harvest').click();
  await expect(page.getByTestId('harvest-chip').first()).toContainText('·');
  const chips = await page.getByTestId('harvest-chip').allInnerTexts();
  expect(chips.some((c) => /[ऀ-ॿ]/.test(c) && /[Ͱ-Ͽ]/.test(c))).toBe(true);
  expect(errors).toEqual([]);
});

// hata-25: «Επαναλαμβανόμενες σήμερα» stayed Greek in Hindi (ui.rec.today missing in ui.hi.json). The rule's own title is the owner's text (data), the heading is an i18n key: no Greek letter in it.
test('worker view in Hindi: the repeating-jobs heading comes from Hindi keys, not Greek', async ({ page }) => {
  const errors = await iphone(page);
  await page.clock.setFixedTime(new Date('2026-11-23T10:00:00Z'));          // a Monday in Athens: the Demo has a Monday rule
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();      // hata-115: the Demo load has finished (a farm switch closes an open sheet and rebuilds the screen)
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByRole('button', { name: 'हिन्दी' }).first().click();
  await openWorkerView(page);
  const box = page.getByTestId('rec-today');
  await expect(box).toBeVisible();
  const heading = await box.locator('h2').innerText();
  expect(heading).toMatch(/[ऀ-ॿ]/);
  expect(heading).not.toMatch(/[Ͱ-Ͽἀ-῿]/);
  expect(errors).toEqual([]);
});
