import { expect, test } from '@playwright/test';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { maxScroll, plusState, scrollTo } from './helpers/bar-plus';

// hata-38 / hata-103 (rewritten for rk-1 b, the «＋» is in the title bar): the hop cases (a)(b) are meaningless now. What stays: Παρατήρηση is opened ONLY from this plus, so it must be reachable in ONE tap at every scroll position and phone size, and from the keyboard.
for (const [width, height] of [[320, 568], [320, 667], [375, 667]] as const) {
  test(`the plus is visible, on screen and the topmost thing at its centre on every scroll step, and Παρατήρηση is one tap behind it (${width}x${height})`, async ({ page }) => {
    await fixClock(page);
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await openSettings(page);
    await loadDemoAndSettle(page, 'demo-season-load');
    await expect(page.getByTestId('demo-banner')).toBeVisible();
    await page.locator('nav.tabs [data-tab="today"]').click();
    await expect(page.getByTestId('harvest-open')).toBeAttached();
    const max = await maxScroll(page);
    let rest: number | undefined;
    for (let y = 0; ; y += 48) {
      await scrollTo(page, Math.min(y, max));
      const p = await plusState(page);
      expect(p.visible && p.onScreen && p.hit && p.inBar, `scroll ${y}: the plus is visible, on screen, reachable and in the bar (${JSON.stringify(p)})`).toBe(true);
      expect(p.w >= (width >= 360 ? 56 : 44) && p.h >= 56, `scroll ${y}: a full-size target (56 px; only under 360 px the plus is 44 px wide)`).toBe(true);
      const share = await page.getByTestId('share-open').evaluate((e) => Math.round(e.getBoundingClientRect().top));   // the bar's buttons move together when its title shrinks; the plus never moves on its own (nothing hops any more)
      rest ??= p.top - share; expect(p.top - share, `scroll ${y}: the plus keeps its place next to the share button`).toBe(rest);
      if (y >= max) break;
    }
    await scrollTo(page, Math.floor(max / 2));
    await page.getByTestId('quick-open').click();   // one tap from the middle of the page: the list, then the entry itself
    await page.getByTestId('quick-observe').click();
    await expect(page.getByTestId('observation-form')).toBeVisible();
  });
}
