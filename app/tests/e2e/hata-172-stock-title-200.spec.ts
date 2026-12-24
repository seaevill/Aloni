import { expect, test, type Locator } from '@playwright/test';
import { loadDemoAndSettle } from './helpers/demo';
import { goTo, iphone } from './helpers/iphone';
import { goTab } from './helpers/tabs';

// hata-172: at 200 % text on a narrow phone, the Demo chip that joins the scrolled bar squeezed «Αποθήκη» so that the word broke in the middle («Αποθήκ / η»).
const lines = (el: Locator) => el.evaluate((e) => {
  const range = document.createRange(); range.selectNodeContents(e);
  return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
});

for (const width of [320, 340]) {
  test(`200 % text at ${width} px: the scrolled «Αποθήκη» title stays one word beside the Demo chip`, async ({ page }) => {
    await page.setViewportSize({ width, height: 667 });
    await iphone(page);
    await page.addStyleTag({ content: 'html { font-size: 200%; }' });
    await goTab(page, 'more'); await page.getByTestId('open-settings').click(); await loadDemoAndSettle(page);
    await goTo(page, 'stock');
    await expect(page.getByTestId('product-stock').first()).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 400));
    const chip = page.getByTestId('demo-chip');
    await expect(chip).toBeVisible();   // the Demo mark is never given up to make room (safety rule 4)
    const title = page.locator('.ds-appbar-title');
    await expect(title).toHaveText('Αποθήκη');
    await expect.poll(() => lines(title)).toBe(1);
    expect(await lines(chip)).toBe(1);
    // the chip stays inside the screen and no smaller than at normal text size (14 px)
    const box = (await chip.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(parseFloat(await chip.evaluate((e) => getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(14);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}
