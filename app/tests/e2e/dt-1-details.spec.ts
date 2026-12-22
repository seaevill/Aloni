import { expect, test, type Page } from '@playwright/test';
import { goTab, openWorkerView } from './helpers/tabs';
import { iphone } from './helpers/iphone';
import { closeCutList, openCutList } from './helpers/cut-list';

// dt-1: things that look broken (design council 2026-11-28, findings 30, 36, 39, 41, 42, 55, 60, 61, 72, 86). One test per finding, all at 375 px on the Demo farm.
test.use({ viewport: { width: 375, height: 812 } });

async function demo(page: Page): Promise<string[]> {
  const errors = await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  return errors;
}
const openWorker = async (page: Page): Promise<void> => { await goTab(page, 'more'); await openWorkerView(page); await expect(page.getByTestId('worker-app')).toBeVisible(); };

test('30: the hourly weather rows keep the hour and the temperature apart', async ({ page }) => {
  await demo(page);
  await page.getByTestId('weather-strip').click();
  const rows = page.getByTestId('weather-hour');
  await expect(rows.first()).toBeVisible();
  const n = await rows.count();
  expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) {
    const [a, b] = await rows.nth(i).evaluate((e) => { const s = e.querySelector('strong')!.getBoundingClientRect(); const v = e.querySelector('span')!.getBoundingClientRect(); return [s.right, v.left]; });
    expect(b - a, `row ${i}: hour and degrees are glued`).toBeGreaterThanOrEqual(8);
  }
});

test('36: no automatic hyphenation of names, headings, cards, segmented buttons or the tab bar', async ({ page }) => {
  await demo(page);
  await openCutList(page);   // Σήμερα's cards are read with the planting rows of the list on the page
  for (const sel of ['h1', '.card', 'nav.tabs button']) {
    const v = await page.locator(sel).first().evaluate((e) => getComputedStyle(e).hyphens);
    expect(v, sel).not.toBe('auto');
  }
  await closeCutList(page);
  await goTab(page, 'more');
  await page.getByTestId('open-register').click();
  await expect(page.getByTestId('register')).toBeVisible();
  expect(await page.locator('.seg button, .card').first().evaluate((e) => getComputedStyle(e).hyphens)).not.toBe('auto');
});

test('39: the app bar touches the top edge (no 16 px strip of page above it) and the Demo ribbon sits directly under it', async ({ page }) => {
  await demo(page);
  for (const tab of ['today', 'crops', 'parcels']) {
    await goTab(page, tab);
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(await page.getByTestId('appbar').evaluate((e) => Math.round(e.getBoundingClientRect().top)), tab).toBe(0);
    expect(await page.getByTestId('demo-banner').evaluate((e) => Math.round(e.getBoundingClientRect().top)), tab).toBe(52);
  }
});

test('41: crop list cards do not touch (a visible gap between rows)', async ({ page }) => {
  await demo(page);
  await goTab(page, 'crops');
  const cards = page.locator('.crop-card');
  await expect(cards.nth(1)).toBeVisible();
  const [a, b] = await Promise.all([cards.nth(0).boundingBox(), cards.nth(1).boundingBox()]);
  expect(b!.y - (a!.y + a!.height)).toBeGreaterThanOrEqual(8);
});

test('42: the last row of a list has no divider under it', async ({ page }) => {
  await demo(page);
  let seen = 0;
  const check = async (where: string): Promise<void> => {
    const r = await page.evaluate(() => { const rows = [...document.querySelectorAll('.ds-row')].filter((e) => !e.nextElementSibling); return { n: rows.length, bad: rows.filter((e) => getComputedStyle(e).borderBottomWidth !== '0px').length }; });
    seen += r.n; expect(r.bad, where).toBe(0);
  };
  await check('today');
  await page.locator('.quick-fab').click();
  await expect(page.locator('.ds-sheet')).toBeVisible();
  await check('quick-add');
  await page.keyboard.press('Escape');
  await goTab(page, 'stock');
  await check('stock');
  expect(seen).toBeGreaterThan(0);
});

test('55: the demo badge in the Μητρώο title draws an icon (no solid black square)', async ({ page }) => {
  await demo(page);
  await goTab(page, 'more');
  await page.getByTestId('open-register').click();
  const badge = page.locator('[data-testid="register"] h1 .badge');
  await expect(badge).toBeVisible();
  const st = await badge.evaluate((e) => { const c = getComputedStyle(e, '::before'); return { content: c.content, mask: c.getPropertyValue('mask-image') || c.getPropertyValue('-webkit-mask-image') }; });
  const drawsNothing = st.content === 'none' || st.content === 'normal';
  expect(drawsNothing || st.mask.includes('svg'), `an empty mask paints a black box: ${JSON.stringify(st)}`).toBe(true);
});

test('60 + 72 + 86: worker view: the bell count sits on the bell, the tray spans the screen, no splash logo', async ({ page }) => {
  await demo(page);
  await openWorker(page);
  expect(await page.locator('.worker-head .bell-btn').evaluate((e) => getComputedStyle(e).position)).toBe('relative');
  const tray = await page.getByTestId('worker-actions').evaluate((e) => { const r = e.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), vw: window.innerWidth }; });
  expect(tray.l).toBe(0); expect(tray.r).toBe(tray.vw);
  expect(await page.locator('.splash').count()).toBe(0);
});

test('61: the active tab has ONE marker (the lime pill), not a second bar on the top edge', async ({ page }) => {
  await demo(page);
  const before = await page.locator('nav.tabs button[aria-current="page"]').evaluate((e) => { const c = getComputedStyle(e, '::before'); return { content: c.content, w: c.width }; });
  expect(['none', 'normal']).toContain(before.content);
  await expect(page.locator('nav.tabs button[aria-current="page"] .ico')).toBeVisible();
});

test('86: the opening logo is gone after the first screen: no splash svg stays in #app, on every tab', async ({ page }) => {
  const errors = await demo(page);
  for (const tab of ['today', 'crops', 'parcels', 'more']) {
    await goTab(page, tab);
    expect(await page.locator('#app > .splash, .splash').count(), tab).toBe(0);
    expect(await page.locator('#app > svg').count(), tab).toBe(0);
  }
  expect(errors).toEqual([]);
});
