import { expect, test, type Page } from '@playwright/test';
import { athensDateTime, DAY_MS, TEST_NOW } from '../helpers/clock';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { loadDemoAndSettle } from './helpers/demo';
import { closeSheetAndSettle } from './helpers/sheet';
import { openOrders, openSettings } from './helpers/tabs';
import { recordFrames, slid } from './helpers/shift-probe';

// op-4 (Bora, 10 Dec): the Παραγγελίες tab was one 5,133 px page (375 px) whose buttons slid while it loaded, and the two preview fixes (#1129, #1257) leave it that long. The permanent fix: a sticky row of the screen's own section
// headings shows ONE section at a time (the tab is short, and a section's own late data cannot push a button of another section), and inside a section nothing that arrives late sits above a button.
// Nothing is removed: every thing that moved is opened from its new section below. No settle wait anywhere in the shift tests.
test.use({ serviceWorkers: 'block' });
const SECTIONS = ['loads', 'dispatch', 'store', 'klouves'] as const;
type Section = (typeof SECTIONS)[number];
const NOON = '2026-11-20T10:30:00Z';
const tomorrow = athensDateTime(Date.parse(TEST_NOW) + DAY_MS).slice(0, 10);
const data = { 'klv.db.cfg': { products: [{ id: 'sp', name: 'Σπανάκι' }, { id: 'ro', name: 'Ρόκα' }], clients: [{ id: 'c1', name: 'Λαϊκή Νίκαιας' }, { id: 'c2', name: 'Μανάβικο Νίκος' }] },
  [`klv.db.day.${tomorrow}`]: { orders: { c1: { sp: 6, ro: 4.5 }, c2: { sp: 3 } } } };
const importFile = (page: Page): Promise<void> => page.getByTestId('orders-file').setInputFiles({ name: 'k.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'klouves', at: TEST_NOW, data })) });
const height = (page: Page): Promise<number> => page.evaluate(() => document.documentElement.scrollHeight);
const chip = (page: Page, s: Section) => page.getByTestId(`orders-nav-${s}`);
async function demoPhone(page: Page, width: number): Promise<void> {
  await page.setViewportSize({ width, height: 812 }); await fixClock(page, NOON); await iphone(page);
  await openSettings(page); await loadDemoAndSettle(page, 'demo-season-load');
}
const show = async (page: Page, s: Section): Promise<void> => { await chip(page, s).click(); await expect(chip(page, s)).toHaveAttribute('aria-pressed', 'true'); };
/** The shift tests only look at what slides, so they run on any build: where there is no section row (main, #1129, #1257) every block is on the page already and nothing is tapped. */
const showIfAny = async (page: Page, s: Section): Promise<void> => { if (await chip(page, s).count()) await show(page, s); };

for (const width of [320, 375, 390, 430]) {
  test(`${width} px: every section of Παραγγελίες is a short page of its own (at most 2,700 px; it was 5,000+), one at a time`, async ({ page }) => {
    await demoPhone(page, width); await openOrders(page);
    await expect(page.getByTestId('orders-nav')).toBeVisible();
    for (const s of SECTIONS) {
      await show(page, s);
      for (const other of SECTIONS.filter((x) => x !== s)) await expect(chip(page, other)).toHaveAttribute('aria-pressed', 'false');
      expect(await height(page), `section ${s}`).toBeLessThanOrEqual(2700);
    }
  });
}

test('the section row stays on screen while a long section is scrolled, and it never leaves the app bar', async ({ page }) => {
  await demoPhone(page, 375); await openOrders(page); await show(page, 'klouves');
  await page.evaluate(() => window.scrollTo(0, 700)); await page.waitForTimeout(150);
  const box = await page.getByTestId('orders-nav').boundingBox();
  expect(box && box.y >= 0 && box.y + box.height <= 140, 'the row sits right under the app bar after scrolling').toBe(true);
  await expect(chip(page, 'klouves')).toBeInViewport();   // the row scrolled sideways to the chip that was tapped
});

test('a chip tap brings the section to its top, and the third chip peeks in at the edge of the row', async ({ page }) => {
  await demoPhone(page, 375); await openOrders(page); await show(page, 'klouves');
  await page.evaluate(() => window.scrollTo(0, 900)); await page.waitForTimeout(150);
  await chip(page, 'klouves').click(); await show(page, 'dispatch'); await page.waitForTimeout(150);
  expect(await page.evaluate(() => window.scrollY), 'the new section starts at its top').toBeLessThanOrEqual(1);
  const third = await chip(page, 'store').boundingBox();
  expect(third && third.x < 375 - 24, 'chip 3 starts inside the screen (a peek), not behind the edge').toBe(true);
});

// every thing that moved is opened from its new place (zero feature loss, PLAN §7 rule 5)
test('reachability: each moved thing opens from its own section', async ({ page }) => {
  await demoPhone(page, 375); await openOrders(page);
  await show(page, 'loads');
  await expect(page.getByTestId('loads-panel')).toBeVisible();
  await page.getByTestId('tomorrow-open').first().click(); await expect(page.locator('.ds-sheet').last()).toBeVisible(); await closeSheetAndSettle(page);
  await show(page, 'dispatch');
  await page.getByTestId('dispatch-tomorrow').click(); await expect(page.getByTestId('dispatch-client').first()).toBeVisible(); await expect(page.getByTestId('dispatch-copy')).toBeVisible();
  await page.getByTestId('open-customers').click(); await expect(page.getByTestId('customer-add')).toBeVisible(); await page.goBack();
  await expect(page.getByTestId('orders-tab')).toBeVisible();
  await show(page, 'store');
  await page.getByTestId('store-row').first().click(); await expect(page.getByTestId('store-sheet')).toBeVisible(); await closeSheetAndSettle(page);
  await page.getByTestId('today-cut7-big').click(); await expect(page.locator('.ds-sheet').last()).toBeVisible(); await closeSheetAndSettle(page);
  await expect(page.getByTestId('store-tomorrow')).toBeVisible();
  await show(page, 'klouves');
  await expect(page.getByTestId('orders-file')).toBeAttached();
  await page.getByTestId('orders-map').locator('summary').click(); await expect(page.getByTestId('orders-map').locator('select').first()).toBeVisible();
  await expect(page.getByTestId('fourweeks')).toBeVisible();
});

// the shift tests: from the tap that opens the tab (or the file) until 2.5 s later, NO button that can be pressed moves (strict: not even once; #1257 allowed one jump of 455 px for two buttons)
async function freshPhone(page: Page, width = 375): Promise<void> { await page.setViewportSize({ width, height: 812 }); await fixClock(page); await iphone(page); }
for (const width of [320, 375, 430]) {
  test(`${width} px: no button moves after the tab opens (first open and return, Demo season, no settle wait)`, async ({ page }) => {
    await demoPhone(page, width);
    const first = await recordFrames(page, () => openOrders(page));
    expect(slid(first)).toEqual([]);
    expect(Object.keys(first[first.length - 1]!.tops).length, 'there are buttons on the settled tab (the test is not vacuous)').toBeGreaterThan(5);
    await page.locator('nav.tabs [data-tab="today"]').click(); await page.waitForTimeout(1200);
    const again = await recordFrames(page, () => openOrders(page));
    expect(slid(again)).toEqual([]);
  });
}
test('no button moves when the Κλούβες file is read (a farm without orders, then a second file over the first), in the section that holds the import', async ({ page }) => {
  await freshPhone(page); await openOrders(page); await showIfAny(page, 'klouves');
  await expect(page.getByTestId('orders-file')).toBeAttached(); await page.waitForTimeout(1800);
  const first = await recordFrames(page, () => importFile(page));
  expect(slid(first)).toEqual([]);
  expect(first[first.length - 1]!.tops.SUMMARY, 'the matching row (the only <summary> on the tab) is on the settled section (the import really arrived)').toBeGreaterThan(0);
  const second = await recordFrames(page, () => importFile(page));
  expect(slid(second)).toEqual([]);
});
test('no button moves when one switches to the dispatch or the loads after the file was read (the sections draw whole, from the one read)', async ({ page }) => {
  await freshPhone(page); await openOrders(page); await showIfAny(page, 'klouves'); await page.waitForTimeout(1800);
  await importFile(page); await expect(page.getByTestId('orders-map')).toBeVisible();
  await expect(page.getByTestId('orders-nav'), 'the section row exists (on a build without it this test is red, not idle)').toBeVisible();
  for (const s of ['dispatch', 'loads'] as const) {
    expect(slid(await recordFrames(page, () => showIfAny(page, s))), `after opening ${s}`).toEqual([]);
    expect(await chip(page, s).count() === 0 || await chip(page, s).getAttribute('aria-pressed') === 'true', `${s} is shown`).toBe(true);
  }
});
