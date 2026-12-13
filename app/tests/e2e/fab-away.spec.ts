import { expect, test } from '@playwright/test';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { maxScroll, plusState, scrollTo } from './helpers/bar-plus';

// hata-38 / hata-103 (rewritten for rk-1 b): the «＋» is in the sticky title bar. The old cases were about a floating plus that hopped off a button, or kept still when no free spot existed (a, b); with the plus in the bar nothing
// is left to hop off (the hop is gone: meaningless, see the PR table). What stays is case (c) and the real reason for all of it: Παρατήρηση is opened ONLY from this plus (the owner's other screens have no entry; the worker has his own form),
// so the plus must be reachable in ONE tap at every scroll position, at every phone size, and must keep working from the keyboard.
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

// (c) of the old file, kept: the plus opens the list from the top of the page, with the four entries, each a 56 px target.
test('the plus opens the four-entry list; each entry is a full-size target', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/');
  await openSettings(page);
  await page.locator('main button.btn').first().click();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await page.getByTestId('quick-open').click();
  for (const id of ['quick-spray', 'quick-harvest', 'quick-observe', 'quick-job']) expect((await page.getByTestId(id).boundingBox())!.height, id).toBeGreaterThanOrEqual(56);
});

// Keyboard and focus: the plus is a real button (Tab reaches it, Enter opens the list, Escape closes it) and says what it does and whether the list is open.
test('keyboard: Tab reaches the plus, Enter opens the list, Escape closes it; the button names the list it opens', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/');
  await openSettings(page);
  await page.locator('main button.btn').first().click();
  await page.locator('nav.tabs [data-tab="today"]').click();
  const plus = page.getByTestId('quick-open');
  await expect(plus).toHaveAttribute('aria-label', /.+/);
  await expect(plus).toHaveAttribute('aria-expanded', 'false');
  for (let i = 0; i < 12 && !(await plus.evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press('Tab');
  expect(await plus.evaluate((e) => e === document.activeElement), 'Tab reaches the plus').toBe(true);
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('quick-menu')).toBeVisible();
  await expect(plus).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('quick-menu')).toHaveCount(0);
});
