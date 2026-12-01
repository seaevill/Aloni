import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';

// Preview «B» of Σήμερα (?today=b, 2 Dec 2026 council): the first screen at 320/375/390/430 px. Safety items stay inside the first 755 px, the order and job rows too (375 and wider), nothing overlaps,
// no «λείπουν» total, and a field under re-entry never reads «ελεύθερη». The old layout (no query) is untouched: the rest of the suite covers it.
const AFTERNOON = '2026-11-20T10:30:00Z';   // 12:30 in Athens
const FOLD = 755;

async function seasonDemoB(page: Page, width: number): Promise<void> {
  await page.setViewportSize({ width, height: 812 });
  await page.clock.setFixedTime(new Date(AFTERNOON));
  await page.goto('/?today=b');
  await openSettings(page);
  await page.getByTestId('demo-season-load').click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('b-ledger')).toBeVisible();
  await expect(page.getByTestId('b-orders')).toContainText('είδη με παραγγελία για αύριο');   // the loads have been read
  await expect(page.getByTestId('cut-today')).toBeVisible();
}
type Box = { x: number; y: number; width: number; height: number };
const boxes = async (page: Page, sel: string): Promise<Box[]> => page.locator(sel).evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y + scrollY, width: r.width, height: r.height }; }));
const bottoms = (bs: Box[]): number[] => bs.map((b) => b.y + b.height);
const meet = (a: Box, b: Box): boolean => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

for (const width of [320, 375, 390, 430]) {
  test(`B first screen at ${width} px: safety inside ${FOLD}, no overlap, no «λείπουν» total`, async ({ page }) => {
    await seasonDemoB(page, width);
    for (const [name, sel] of [['REI lines', '[data-safety="rei"]'], ['unknown rows', '[data-safety="unknown"]'], ['held count', '[data-testid="b-held"]'], ...(width >= 375 ? [['weather numbers', '[data-testid="b-weather"]'] as const] : [])] as const) {   // at 320 the weather row starts inside the fold but its second line ends at ~807 px (reported in the PR)
      const b = await boxes(page, sel);
      expect(b.length, `${name} are on the page`).toBeGreaterThan(0);
      expect(Math.max(...bottoms(b)), `${name} end inside ${FOLD} px`).toBeLessThanOrEqual(FOLD);
    }
    if (width >= 375) for (const id of ['b-orders', 'b-jobs']) expect(Math.max(...bottoms(await boxes(page, `[data-testid="${id}"]`))), `${id} inside ${FOLD} px`).toBeLessThanOrEqual(FOLD);
    // no overlap between the first-screen blocks, no sideways scroll
    const blocks = [...await boxes(page, '[data-testid="rei-line"]'), ...await boxes(page, '[data-testid="b-unknown-group"]'), ...await boxes(page, '[data-testid="b-ledger"] > *'), ...await boxes(page, '.b-pair > *'), ...await boxes(page, '[data-testid="b-weather"]')];
    for (let i = 0; i < blocks.length; i += 1) for (let j = i + 1; j < blocks.length; j += 1) expect(meet(blocks[i]!, blocks[j]!), `blocks ${i} and ${j} overlap`).toBe(false);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll').toBe(true);
    const text = await page.locator('main').innerText();
    expect(text).not.toMatch(/λείπ(ουν|ει)/);
    await expect(page.getByTestId('quick-open')).toHaveCount(0);   // nothing floats over Σήμερα in this preview
    await expect(page.getByTestId('b-held')).toContainText(/\d{2}:\d{2}/);   // the first wait end carries its time
  });
}

test('B: a planting on Πευκάκια (re-entry line) is never «ελεύθερη»; the numbers come with their rows', async ({ page }) => {
  await seasonDemoB(page, 375);
  await expect(page.locator('[data-testid="rei-line"]', { hasText: 'Πευκάκια' })).toHaveCount(1);
  const rows = page.getByTestId('cut').filter({ hasText: 'Πευκάκια' });
  expect(await rows.count()).toBeGreaterThan(0);
  expect(await rows.allInnerTexts()).not.toEqual(expect.arrayContaining([expect.stringMatching(/ελεύθερ/i)]));
  // hata-67 / council Q2: the number is the count of ordered crop types; the line under it is names only
  const orders = await page.getByTestId('b-orders').innerText();
  expect(orders).toMatch(/^\d+\s*είδη με παραγγελία για αύριο/);
  expect(orders).not.toMatch(/στην αποθήκη|κόπηκαν|λείπ/);
  const sub = (await page.getByTestId('b-orders').locator('.b-m').innerText()).replace(/Φορτώσεις σήμερα που δεν έχουν σημειωθεί: \d+/, '').replace(/και \d+ ακόμα/, '');
  expect(sub, 'names only: no digit outside «και N ακόμα» and the unmarked-loads count').not.toMatch(/\d/);
  expect(orders).toContain('Δεν κόβονται:');   // Demo has crops that cannot be cut: they are named
  expect(orders).toContain('Ρόκα');
  // the number keeps ONE meaning: the same ordered crop types, with or without a noCut crop, as the board's rows
  const n = Number(orders.match(/^\d+/)![0]);
  await page.getByTestId('b-orders').click();
  await expect(page.getByTestId('tomorrow-row')).toHaveCount(n);
});

test('B: «Φόρτωση σήμερα» opens the loads sheet, «Καταγραφή» the quick-add list, an unknown row the wait sheet', async ({ page }) => {
  await seasonDemoB(page, 375);
  await page.getByTestId('b-loads').click();
  await expect(page.getByTestId('sheet-loads')).toBeVisible();
  await page.getByTestId('sheet-close').first().click();
  await page.getByTestId('b-add').click();
  await expect(page.getByTestId('quick-menu')).toBeVisible();
  await expect(page.getByTestId('quick-harvest')).toBeVisible();
  await page.getByTestId('sheet-close').first().click();
  await page.getByTestId('b-unknown').first().click();
  await expect(page.locator('[data-testid^="sheet-"]').first()).toBeVisible();
});

test('without ?today=b the old Σήμερα is drawn (the switch is off)', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await openSettings(page);
  await page.getByTestId('demo-season-load').click();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('conditions')).toBeVisible();
  await expect(page.getByTestId('b-ledger')).toHaveCount(0);
});
