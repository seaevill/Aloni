import { expect, test, type Page } from '@playwright/test';
import { goTab } from './helpers/tabs';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';
import { settleLayout } from './helpers/settle';

// dv-13: ONE app bar on the five tab screens (docs/design/v2/PLAN.md §3). A sticky 52 px bar with at most two icon buttons and the page title in it (big, shrinking once the page scrolls), the Demo strip under the bar that leaves with the page
// and then shows as a chip IN the bar (the Demo mark is always on screen). No forest band. At 768 px the bar and the cards share one edge.
const TABS: Array<[string, string]> = [['today', 'Σήμερα'], ['crops', 'Φυτά'], ['parcels', 'Χωράφια'], ['stock', 'Αποθήκη'], ['more', 'Άλλα']];

async function demo(page: Page): Promise<void> {
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
}

test('every tab screen has the same bar: sticky 52 px, the big title in it, at most 2 icon buttons, no forest band, the Demo strip right under it', async ({ page }) => {
  await demo(page);
  for (const [id, name] of TABS) {
    await goTab(page, id);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.getByTestId('appbar'), id).toHaveCount(1);
    await expect(page.locator('main .ds-appbar-title'), id).toHaveCount(1);
    await expect(page.locator('main h1'), `${id}: one h1`).toHaveCount(1);
    await expect(page.getByTestId('appbar').locator('.ds-appbar-title'), `${id}: the title is in the bar`).toHaveText(name);
    await expect(page.locator('.ds-appbar-title'), `${id}: big at the top of the page`).toHaveCSS('font-size', '28px');
    await expect(page.locator('main .band, main .today-head'), `${id}: the forest band is retired`).toHaveCount(0);
    const f = await page.evaluate(() => {
      const bar = document.querySelector('[data-testid="appbar"]')!; const cs = getComputedStyle(bar); const strip = document.querySelector('[data-testid="demo-banner"]')!.getBoundingClientRect(); const r = bar.getBoundingClientRect();
      return { pos: cs.position, h: Math.round(r.height), top: Math.round(r.top), bg: cs.backgroundColor, stripTop: Math.round(strip.top), barBottom: Math.round(r.bottom), buttons: bar.querySelectorAll('[data-testid="appbar-actions"] button').length, btnH: [...bar.querySelectorAll('button')].map((b) => Math.round(b.getBoundingClientRect().height)) };
    });
    expect(f.pos, id).toBe('sticky'); expect(f.h, id).toBe(52); expect(f.top, `${id}: the bar touches the top edge`).toBe(0);
    expect(f.bg, `${id}: not forest`).not.toBe('rgb(11, 53, 37)');
    expect(f.stripTop, `${id}: the Demo strip sits directly under the bar`).toBe(f.barBottom);
    expect(f.buttons, id).toBeLessThanOrEqual(2);
    for (const h of f.btnH) expect(h, `${id}: icon buttons are 56 px targets`).toBeGreaterThanOrEqual(56);
  }
  await goTab(page, 'today');
  await expect(page.getByTestId('appbar-actions').locator('button')).toHaveCount(2);              // bell and share keep their place
  await expect(page.getByTestId('bell')).toBeVisible(); await expect(page.getByTestId('share-open')).toBeVisible();
  await expect(page.getByTestId('brand')).toHaveText('Αλώνι');
});

test('scrolling: the bar stays, its title shrinks, the Demo strip leaves and the chip takes over; back at the top the chip is gone', async ({ page }) => {
  await demo(page);
  await goTab(page, 'today');
  await expect(page.getByTestId('cut-today')).toBeVisible();   // q-3p: the cut block follows later reads than the Demo strip; until then the page is too short and every scroll below is clamped
  await settleLayout(page, 'today-counts');
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.locator('.ds-appbar-title')).toHaveCSS('font-size', '28px');
  await expect(page.getByTestId('demo-chip')).toBeHidden();
  for (const y of [0, 60, 200, 700, 1500]) {
    await page.evaluate((to) => window.scrollTo(0, to), y);
    await page.waitForTimeout(400);
    const f = await page.evaluate(() => {
      const bar = document.querySelector('[data-testid="appbar"]')!.getBoundingClientRect(); const strip = document.querySelector('[data-testid="demo-banner"]')!.getBoundingClientRect(); const chip = document.querySelector('[data-testid="demo-chip"]')!;
      const chipOn = getComputedStyle(chip).display !== 'none';
      return { barTop: Math.round(bar.top), stripShown: strip.bottom > bar.bottom && strip.top < window.innerHeight, chipOn, size: getComputedStyle(document.querySelector('.ds-appbar-title')!).fontSize };
    });
    expect(f.barTop, `y=${y}: sticky`).toBe(0);
    expect(f.stripShown || f.chipOn, `y=${y}: the Demo mark is on screen (strip or chip)`).toBe(true);
    if (y >= 60) expect(f.size, `y=${y}: the title is the 17 px row title`).toBe('17px');
    if (y >= 700) expect(f.chipOn, `y=${y}`).toBe(true);
  }
  await expect(page.getByTestId('demo-chip')).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.getByTestId('demo-chip')).toBeHidden();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
});

test('the real farm has the same bar and no Demo mark at all (neither strip nor chip)', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  for (const [id, name] of TABS) {
    await goTab(page, id);
    await expect(page.locator('main .ds-appbar-title'), id).toHaveText(name);
    await expect(page.getByTestId('demo-banner'), id).toHaveCount(0);
    await expect(page.getByTestId('demo-chip'), id).toHaveCount(0);
  }
});

test('768 px: the bar, the title and the cards share one edge, and the bar is as wide as the page column', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 900 });
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await goTab(page, 'more');
  await expect(page.getByTestId('more-menu')).toBeVisible();
  const f = await page.evaluate(() => {
    const main = document.querySelector('main')!.getBoundingClientRect(); const bar = document.querySelector('[data-testid="appbar"]')!.getBoundingClientRect();
    const title = document.querySelector('.ds-appbar-title')!.getBoundingClientRect(); const list = document.querySelector('.ds-list')!.getBoundingClientRect();
    return { mainL: main.left, barL: bar.left, barW: bar.width, mainW: main.width, titleL: title.left, listL: list.left };
  });
  expect(Math.round(f.barL)).toBe(Math.round(f.mainL)); expect(Math.round(f.barW)).toBe(Math.round(f.mainW));
  expect(Math.round(f.titleL), 'the title starts where the cards start').toBe(Math.round(f.listL));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(768);
});
