import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openWorkerView } from './helpers/tabs';

// hata-166: the chosen planting line of the harvest form printed crop and field glued together («ΣπανάκιΚάτω Κάμπος»).
test('harvest form: the chosen crop and field are separated, seen and read', async ({ page }) => {
  const errors = await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openWorkerView(page);
  await page.getByTestId('worker-tab-harvest').click();
  const chip = page.getByTestId('harvest-chip').first();
  await expect(chip).toBeVisible();
  await chip.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await chip.click({ force: true });
  const line = page.getByTestId('harvest-chosen');
  await expect(line).toBeVisible();
  const crop = (await line.locator('strong').textContent())!;
  const field = (await line.locator('small').textContent())!;
  expect(crop.length).toBeGreaterThan(0);
  expect(field.length).toBeGreaterThan(0);
  await line.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  if (process.env.HATA166_SHOT) await page.screenshot({ path: process.env.HATA166_SHOT });
  // the same « · » that other lines of the form use: seen and read, never «ΣπανάκιΚάτω Κάμπος»
  expect(await line.textContent()).toBe(`${crop} · ${field}`);
  expect(await line.innerText()).toBe(`${crop} · ${field}`);
  expect(errors).toEqual([]);
});
