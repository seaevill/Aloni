import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// hata-148: leaving a sub-screen by a TAB (not by Back) must not leave its scroll loop running. Real scenario: scroll the Άλλα menu down, open Ρυθμίσεις (the tabs stay), tap another tab:
// the new tab opened at 0 and was then pulled to ~300 by itself, and on a short page every frame of the loop undid the person's own scroll. Back from a screen must still land where it was.

declare global { interface Window { __scrollCalls: Array<[number, number]> } }

/** Records every window.scrollTo (test side, no app hook), the first one is the app's own «open at the top». */
async function record(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.__scrollCalls = [];
    const orig = window.scrollTo.bind(window) as (...a: unknown[]) => void;
    window.scrollTo = ((...a: unknown[]) => { const [x, y] = typeof a[0] === 'object' ? [(a[0] as { left?: number }).left ?? 0, (a[0] as { top?: number }).top ?? 0] : [a[0] as number, a[1] as number]; window.__scrollCalls.push([x, y]); orig(...a); }) as typeof window.scrollTo;
  });
}

/** Demo farm loaded, the Άλλα menu scrolled down, Ρυθμίσεις opened on top of it (the tabs stay visible). Returns the scroll the menu had. */
async function menuScrolledThenSettings(page: Page): Promise<number> {
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page);
  await goTab(page, 'more');
  await expect(page.getByTestId('open-settings')).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 340));
  const y = await page.evaluate(() => window.scrollY);
  expect(y).toBeGreaterThan(250);          // the precondition: the menu really was scrolled down
  await page.getByTestId('open-settings').click({ force: true });
  await expect(page.getByTestId('demo-load')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);     // a sub-screen opens at the top
  return y;
}

/** The page's scroll on every frame for `ms`: the highest value seen. */
const watchMax = (page: Page, ms: number): Promise<number> => page.evaluate((span) => new Promise<number>((done) => {
  let max = 0; const t0 = performance.now();
  const f = (): void => { max = Math.max(max, window.scrollY); if (performance.now() - t0 < span) requestAnimationFrame(f); else done(max); };
  requestAnimationFrame(f);
}), ms);

for (const tab of ['parcels', 'crops', 'today'] as const) {
  test(`Άλλα scrolled → Ρυθμίσεις → tab «${tab}» (no Back): the new tab stays at 0 and no scrollTo(0, y>0) follows`, async ({ page }) => {
    await record(page);
    await menuScrolledThenSettings(page);
    await page.evaluate(() => { window.__scrollCalls = []; });
    await goTab(page, tab);
    expect(await watchMax(page, 1200)).toBe(0);                                         // (i) 0 now and for 1.2 s
    const calls = await page.evaluate(() => window.__scrollCalls);
    expect(calls.filter(([, y]) => y > 0)).toEqual([]);                                  // the leaving screen asked for no restore
  });
}

test('a scroll the person makes right after the tab switch is not undone by the old screen', async ({ page }) => {
  await record(page);
  await menuScrolledThenSettings(page);
  await goTab(page, 'parcels');
  await page.waitForTimeout(100);
  await page.mouse.move(180, 300);
  await page.mouse.wheel(0, 150);
  await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 3000 }).toBe(150);     // the wheel's 150 px from the top, nothing else
  expect(await watchMax(page, 1000)).toBe(150);                                          // (ii) it stays where the person put it
  expect(await page.evaluate(() => window.scrollY)).toBe(150);
});

for (const how of ['in-app Πίσω', 'browser history back'] as const) {
  test(`Back (${how}) from Ρυθμίσεις still lands the Άλλα menu at its previous scroll`, async ({ page }) => {
    const y = await menuScrolledThenSettings(page);
    if (how === 'in-app Πίσω') await page.getByTestId('appbar-back').click(); else await page.goBack();
    await expect(page.getByTestId('open-settings')).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(y - 3);
    expect(Math.abs((await page.evaluate(() => window.scrollY)) - y)).toBeLessThanOrEqual(2);
  });
}

test('tapping the same tab (Άλλα) while Ρυθμίσεις is open closes it and the menu keeps its scroll', async ({ page }) => {
  const y = await menuScrolledThenSettings(page);
  await goTab(page, 'more');
  await expect(page.getByTestId('open-settings')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(y - 3);
});
