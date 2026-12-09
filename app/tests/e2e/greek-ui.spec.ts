import { expect, test } from '@playwright/test';
import { goTab } from './helpers/tabs';
import { APP_NAME } from '../../src/config';

// The Greek UI chrome must not contain English words (the v2 prototype showed an English toast in Greek mode).
const TABS = ['today', 'crops', 'parcels', 'stock', 'more'] as const;

test('Greek UI has no English words on any tab', async ({ page }) => {
  await page.goto('/');
  for (const id of TABS) {
    await goTab(page, id);
    // q-3e: the build id (a hex hash such as «050bef6» that looks like a word) sits in its own element; hide only that element, everything else is still checked
    await page.evaluate(() => document.querySelectorAll<HTMLElement>('[data-testid="build-id"]').forEach((e) => { e.style.display = 'none'; }));
    const text = (await page.locator('body').innerText()).replaceAll(APP_NAME, '');
    const latin = text.match(/[A-Za-z]{3,}/g) ?? [];
    expect(latin, `Latin words on tab ${id}`).toEqual([]);
  }
});

test('the build id is its own hex element on Άλλα', async ({ page }) => {
  await page.goto('/');
  await goTab(page, 'more');
  await expect(page.getByTestId('build-id')).toHaveText(/^[0-9a-f]{7}$/);
});
