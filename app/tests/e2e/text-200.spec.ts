import { expect, test } from '@playwright/test';
import { eachScreen, iphone } from './helpers/iphone';
import { settleDrawn } from './helpers/settle';

// Accessibility (D15): the phone's «larger text» setting at 200 % must not push any screen sideways. Fonts are rem tokens, so the root size scales them.
test('200 % text size: no sideways scroll on any screen, el/tr/en, empty and demo', async ({ page }) => {
  test.setTimeout(240_000);
  await iphone(page);
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });
  expect(await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize))).toBe(32);
  expect(await page.locator('h1').first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(56); // the tokens really follow the root size
  const failures: string[] = [];
  await eachScreen(page, async ({ lang, route, state }) => {
    await settleDrawn(page);   // hata-169: rows come from the phone's database after the tap; an unfinished screen is narrower than the finished one
    if (route === 'stock' && state === 'demo') await expect(page.getByTestId('product-stock').first()).toBeVisible();
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - 375);
    if (wide > 0) failures.push(`${state}/${lang}/${route}: ${wide}px too wide`);
    const clipped = await page.evaluate(() => [...document.querySelectorAll('nav.tabs button')].filter((b) => b.scrollWidth > b.clientWidth + 1).length);   // a tab label must fit inside its own cell (every engine)
    if (clipped > 0) failures.push(`${state}/${lang}/${route}: ${clipped} tab labels overflow their cell`);
  });
  expect(failures).toEqual([]);
});
