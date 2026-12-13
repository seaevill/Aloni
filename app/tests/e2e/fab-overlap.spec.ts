import { expect, test } from '@playwright/test';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { coveredBy, maxScroll, plusState, scrollTo } from './helpers/bar-plus';

// hata-2 / hata-4 / hata-43 (rewritten for rk-1 b, the «＋» is in the title bar): at every scroll step the plus is in the bar and every page button and text line named here has ITSELF on top at its centre.
const OWN = ['spray-open', 'harvest-open', 'job-open'];
const TEXT = ['today-register', 'cut-head', 'loads-line'];
for (const width of [320, 375, 390]) {
  test(`nothing covers the spray / harvest / job buttons and the plus stays in the bar (${width} px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 667 });
    await page.goto('/');
    await openSettings(page);
    await page.locator('main button.btn').first().click();
    await expect(page.getByTestId('demo-banner')).toBeVisible();
    await page.locator('nav.tabs [data-tab="today"]').click();
    await expect(page.getByTestId('harvest-open')).toBeAttached();
    const max = await maxScroll(page);
    let steps = 0;
    for (let y = 0; ; y += 24) {
      await scrollTo(page, Math.min(y, max));
      const p = await plusState(page);
      expect(p.inBar && p.position !== 'fixed' && p.onScreen && p.hit && p.visible, `scroll ${y}: the plus is in the bar, on screen and reachable (${JSON.stringify(p)})`).toBe(true);
      expect(await coveredBy(page, OWN.map((id) => `[data-testid=${id}]`).join(', ')), `scroll ${y}: something sits on a page button`).toEqual([]);
      steps++;
      if (y >= max) break;
    }
    expect(steps, 'the whole page was walked').toBeGreaterThan(20);
  });
}

// hata-4 / hata-43: the same walk for the TEXT lines.
for (const width of [320, 375, 390]) {
  test(`nothing covers the register line, the «Για κοπή σήμερα» header text or the loads sentence (${width} px)`, async ({ page }) => {
    await fixClock(page);
    await page.setViewportSize({ width, height: 667 });
    await page.goto('/');
    await openSettings(page);
    await loadDemoAndSettle(page, 'demo-season-load');
    await expect(page.getByTestId('demo-banner')).toBeVisible();
    await page.locator('nav.tabs [data-tab="today"]').click();
    for (const id of TEXT) await expect(page.getByTestId(id), `${id} is on the page`).toBeAttached();
    const max = await maxScroll(page);
    for (let y = 0; ; y += 24) {
      await scrollTo(page, Math.min(y, max));
      expect(await coveredBy(page, TEXT.map((id) => `[data-testid=${id}]`).join(', '), true), `scroll ${y}: something sits on the text`).toEqual([]);
      if (y >= max) break;
    }
  });
}
