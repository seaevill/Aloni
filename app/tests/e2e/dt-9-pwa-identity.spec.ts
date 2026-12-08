import { expect, test, type Page } from '@playwright/test';
import { APP_NAME, APP_NAME_EL } from '../../src/config';
import { goTab } from './helpers/tabs';

// dt-9: the title changes with the screen (app switcher, VoiceOver), the status bar and the install splash share the page colour.
const hex = (c: string): string => '#' + (c.match(/\d+/g) ?? []).slice(0, 3).map((n) => Number(n).toString(16).padStart(2, '0')).join('');
const pageColour = (page: Page): Promise<string> => page.evaluate(() => getComputedStyle(document.body).backgroundColor).then(hex);
const themeMeta = async (page: Page): Promise<string> => (await page.locator('meta[name="theme-color"]').getAttribute('content')) ?? '';

test('every tab has its own document title in Greek, with the app name from config', async ({ page }) => {
  await page.goto('/');
  const seen: string[] = [];
  for (const [id, name] of [['today', 'Σήμερα'], ['crops', 'Φυτά'], ['parcels', 'Χωράφια'], ['orders', 'Παραγγελίες'], ['stock', 'Αποθήκη'], ['more', 'Άλλα']]) {
    await goTab(page, id);
    await expect(page).toHaveTitle(`${name} · ${APP_NAME_EL}`);
    seen.push(await page.title());
  }
  expect(new Set(seen).size).toBe(6);
});

test('the worker screen in Hindi: its title comes from the worker-title key', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByRole('button', { name: 'हिन्दी' }).click();
  await page.getByTestId('open-worker-view').click();
  await expect(page.getByTestId('worker-app')).toBeVisible();
  await expect(page).toHaveTitle(`खेत के काम · ${APP_NAME}`);
});

test('status bar and install splash use the page colour: meta theme-color, manifest theme and background', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.getByTestId('empty-state')).toBeVisible();
  const colour = await pageColour(page);
  expect(hex(await themeMeta(page))).toBe(colour);
  const m = await (await request.get((await page.locator('link[rel="manifest"]').getAttribute('href')) ?? '')).json() as { theme_color: string; background_color: string };
  expect(m.background_color.toLowerCase()).toBe(colour);
  expect(m.theme_color.toLowerCase()).toBe(colour);
});

test('«Φως ημέρας» changes the page colour and the status bar follows it', async ({ page }) => {
  await page.goto('/');
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-settings').click();
  await page.getByTestId('sun-on').click();
  await expect(page.locator('html')).toHaveAttribute('data-sun', '');
  await expect.poll(async () => hex(await themeMeta(page))).toBe('#ffffff');
});
