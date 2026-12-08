import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

// ar-1a (product research §7 F1): «Κοπή σήμερα». ONE row in the Κοπή block of Σήμερα opens the page: per crop ordered TODAY «Να κοπούν σήμερα: N» (ordered − cut today), the free plantings under it, and the plantings in a waiting
// period or with an unknown one in a SEPARATE part that is never counted (QA P0-2). Owner only; the Demo farm's orders never show on a real farm.
test.use({ viewport: { width: 375, height: 812 } });
const LOAD_DAY = '2026-11-19T10:00:00Z';   // the season Demo has its orders for 2026-11-20
const ORDER_DAY = '2026-11-20T09:00:00Z';  // 11:00 in Athens: the day the Demo orders are for
const norm = (s: string): string => s.replace(/\s+/g, ' ').trim();

async function demoToday(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date(LOAD_DAY));
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await page.clock.setFixedTime(new Date(ORDER_DAY));
  await page.reload();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('cut-today')).toBeVisible();
}
/** Σήμερα gets no new row (the screen-heights budget): the page opens from the cut sheet (the big «Για κοπή σήμερα» number) and from the loads board of today. */
async function openPage(page: Page): Promise<void> {
  await page.getByTestId('num-cut').click();
  await expect(page.getByTestId('sheet-cut')).toBeVisible();
  await page.getByTestId('cutlist-line').click();
  await expect(page.getByTestId('sheet-cutlist')).toBeVisible();
  await expect(page.getByTestId('cutlist-row').first()).toBeVisible();
}
const card = (page: Page, name: string) => page.getByTestId('cutlist-row').filter({ has: page.locator('strong', { hasText: new RegExp(`^${name}$`) }) });

test('Σήμερα itself stays as long as it was; the page opens from the cut sheet and from the loads board of today (one row, 56–72 px); each ordered crop says how many crates are still to cut and the two numbers behind it', async ({ page }) => {
  await demoToday(page);
  await expect(page.locator('main').getByTestId('cutlist-line')).toHaveCount(0);
  await page.getByTestId('loads-line').click();
  const viaBoard = page.getByTestId('sheet-loads').getByTestId('cutlist-line');
  await expect(viaBoard).toHaveText('Κοπή σήμερα');
  await viaBoard.click();
  await expect(page.getByTestId('sheet-cutlist')).toBeVisible();
  await page.getByTestId('sheet-close').click();
  await page.getByTestId('num-cut').click();
  const entry = page.getByTestId('sheet-cut').getByTestId('cutlist-line');
  await expect(entry).toHaveCount(1);
  const h = (await entry.boundingBox())!.height;
  expect(h, `the row is ${h} px`).toBeGreaterThanOrEqual(56);
  expect(h, `the row is ${h} px`).toBeLessThanOrEqual(72);
  await page.getByTestId('sheet-close').click();
  await openPage(page);
  const sp = card(page, 'Σπανάκι');
  await expect(sp.getByTestId('cutlist-tocut')).toHaveText('Να κοπούν σήμερα: 20');
  await expect(sp.getByTestId('cutlist-facts')).toHaveText('Παραγγέλθηκαν 20 · σήμερα κόπηκαν 0');
  const names = await page.getByTestId('cutlist-row').locator('strong').filter({ hasNotText: /Να κοπούν/ }).allInnerTexts();
  expect(names.filter((n) => !n.startsWith('Να κοπούν'))).toEqual(['Άνηθος', 'Αντίδια', 'Μαϊντανός', 'Ρόκα', 'Σπανάκι'].filter((n) => names.includes(n)));   // A–Z
});

test('escape: a planting in a waiting period or with an unknown one is never listed or counted as free; it sits apart under «δεν μετρούν»', async ({ page }) => {
  await demoToday(page);
  await openPage(page);
  // Ρόκα: every planting is waiting (Πευκάκια) or unknown (Ράχη): nothing is free
  const rocket = card(page, 'Ρόκα');
  await expect(rocket.getByTestId('cutlist-free')).toHaveCount(0);
  await expect(rocket.getByTestId('cutlist-nofree')).toHaveText('Καμία φύτευση χωρίς αναμονή.');
  expect(await rocket.innerText()).not.toMatch(/Πευκάκια|Ράχη/);
  // Σπανάκι: the free line names only the free field
  const free = norm(await card(page, 'Σπανάκι').getByTestId('cutlist-free').innerText());
  expect(free).toBe('Χωρίς αναμονή: Μεγάλος Κάμπος');
  // the held part names the others, with their reason
  const held = page.getByTestId('cutlist-held');
  await expect(held.getByRole('heading')).toHaveText('Σε αναμονή ή άγνωστη αναμονή: δεν μετρούν');
  const rows = (await held.getByTestId('cutlist-held-row').allInnerTexts()).map(norm);
  expect(rows.some((r) => r.startsWith('Ρόκα Ράχη') && r.includes('Λείπει αναμονή'))).toBe(true);
  expect(rows.some((r) => r.startsWith('Ρόκα Πευκάκια') && r.includes('αναμονή έως'))).toBe(true);
  expect(rows.some((r) => r.startsWith('Σπανάκι Πευκάκια'))).toBe(true);
  // no verdict words, no total
  expect(await page.getByTestId('sheet-cutlist').innerText()).not.toMatch(/ασφαλ|σύνολο|Σύνολο/);
});

test('the numbers are the same as the board of the day (one source): ordered per crop', async ({ page }) => {
  await demoToday(page);
  await page.getByTestId('loads-line').click();
  const board = page.getByTestId('sheet-loads');
  await expect(board.getByTestId('tomorrow-row').first()).toBeVisible();
  const ordered: Record<string, string> = {};
  for (const row of await board.getByTestId('tomorrow-row').all()) {
    const name = norm(await row.getByTestId('tomorrow-open').innerText());
    ordered[name] = (norm(await row.getByTestId('tomorrow-facts').innerText()).match(/^Παραγγέλθηκαν (\S+) /) ?? [])[1] ?? '';
  }
  await page.getByTestId('sheet-close').click();
  await openPage(page);
  for (const [name, n] of Object.entries(ordered)) {
    if (n === '' || n === '0') continue;
    await expect(card(page, name).getByTestId('cutlist-facts')).toContainText(`Παραγγέλθηκαν ${n} ·`);
  }
});

test('Demo leak: a real farm shows no row on Σήμερα and no Demo crop on the page; a worker cannot open the page', async ({ page }) => {
  await page.clock.setFixedTime(new Date(ORDER_DAY));
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').first().click();
  await page.locator('main input.input').nth(0).fill('Κάτω Κάμπος'); await page.locator('main input.input').nth(1).fill('0,5');
  await page.getByTestId('parcel-save').click();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('cut-today')).toBeVisible();
  await expect(page.getByTestId('cutlist-line')).toHaveCount(0);
  // the address typed on the real farm: nothing of the Demo
  const hash = await page.evaluate(() => location.hash);
  await page.evaluate((h) => { location.hash = `${h.split('/').slice(0, 3).join('/')}/sheet/cutlist/today`; }, hash);
  await page.reload();
  await expect(page.getByTestId('sheet-cutlist')).toBeVisible();
  await expect(page.getByTestId('cutlist-row')).toHaveCount(0);
  expect(await page.getByTestId('sheet-cutlist').innerText()).not.toMatch(/Σπανάκι|Ρόκα|Πευκάκια/);
});

test('worker view: the typed address of the page opens nothing', async ({ page }) => {
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-worker-view').click();
  await expect(page.getByTestId('worker-app')).toBeVisible();
  await page.evaluate(() => { location.hash = '#/demo/today/sheet/cutlist/today'; });
  await page.reload();
  await expect(page.getByTestId('worker-app')).toBeVisible();
  await expect(page.locator('.ds-sheet-layer')).toHaveCount(0);
  await expect(page.getByTestId('sheet-cutlist')).toHaveCount(0);
});
