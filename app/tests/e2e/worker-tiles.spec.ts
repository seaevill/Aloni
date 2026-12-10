import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openWorkerView } from './helpers/tabs';

test.use({ viewport: { width: 375, height: 812 } });

test('the two worker bottom buttons are big tiles: an icon above a short label, at least 72 px tall, and they answer a press', async ({ page }) => {
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();      // hata-115: the Demo load has finished (a farm switch closes an open sheet and rebuilds the screen)
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openWorkerView(page);
  for (const id of ['harvest', 'observe']) {
    const tab = page.getByTestId(`worker-tab-${id}`);
    await expect(tab.locator('svg')).toHaveCount(1);
    expect((await tab.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(72);
  }
  const tab = page.getByTestId('worker-tab-harvest');
  await tab.hover();
  await page.mouse.down();
  await expect(tab).toHaveCSS('transform', /matrix/);          // pressed: slightly smaller (the :active rule), never a layout shift
  await page.mouse.up();
});
