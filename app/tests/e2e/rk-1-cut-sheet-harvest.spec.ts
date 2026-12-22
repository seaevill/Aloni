import { expect, test, type Page } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { loadDemoAndSettle } from './helpers/demo';
import { goTab, openSettings } from './helpers/tabs';
import { rowsOf } from './helpers/refuse-write';

// rk-1 (4a): the cut list sheet («Λίστα κοπής» of the target drawing) records a cut like the rows on Σήμερα do, BEFORE those rows move off Σήμερα in a later slice.
// A free planting's row has a «Κοπή» button that opens the harvest form with that planting. Escape attempts: a planting that is waiting, unknown or on a re-entry field has NO button; an unread table gives no button at all.
async function seasonDemo(page: Page, width = 375): Promise<void> {
  await page.setViewportSize({ width, height: 812 });
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await goTab(page, 'today');
  await expect(page.getByTestId('cut-today')).toBeVisible();
}
const openList = async (page: Page) => {
  await page.getByTestId('num-cut').click();
  await expect(page.getByTestId('sheet-cut')).toBeVisible();
  await expect(page.getByTestId('sheet-group').first()).toBeVisible();
};

for (const width of [320, 375]) {
  test(`cut list sheet at ${width} px: one «Κοπή» per free planting, a 56 px target, no sideways scroll`, async ({ page }) => {
    await seasonDemo(page, width);
    const free = Number((await page.getByTestId('num-cut').locator('strong').innerText()).trim());
    expect(free).toBeGreaterThan(0);
    await openList(page);
    const buttons = page.getByTestId('sheet-cut-harvest');
    await expect(buttons).toHaveCount(free);
    for (const b of await buttons.all()) {
      await expect(b).toHaveText('Κοπή');
      const box = (await b.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(56 - 0.1);   // the box is a float difference inside the sheet (55.99997); same tolerance as rk-1-today-cut-card
      expect(box.x + box.width).toBeLessThanOrEqual(width);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    if (process.env.RK1_SHOTS) await page.screenshot({ path: `${process.env.RK1_SHOTS}/rk-1d-cut-sheet-${width}-after.png` });
  });
}

test('«Κοπή» in the sheet opens the harvest form with that planting; cancel and Back return to Σήμερα without the sheet; nothing is written', async ({ page }) => {
  await seasonDemo(page);
  const before = (await rowsOf(page, 'job_harvest')).length;
  await openList(page);
  const first = page.getByTestId('sheet-cut-harvest').first();
  const label = (await first.getAttribute('aria-label'))!;
  const [, crop, field] = label.split(' · ');
  await first.click();
  await expect(page.getByTestId('harvest-crates')).toBeVisible();
  await expect(page.getByTestId('sheet-cut')).toHaveCount(0);
  const chosen = page.getByTestId('harvest-chosen');
  await expect(chosen).toContainText(crop!);
  await expect(chosen).toContainText(field!);
  await page.goBack();
  await expect(page.getByTestId('cut-today')).toBeVisible();
  await expect(page.getByTestId('harvest-crates')).toHaveCount(0);
  await expect(page.getByTestId('sheet-cut')).toHaveCount(0);
  expect(page.url()).toMatch(/#\/demo\/today$/);
  await openList(page);
  await page.getByTestId('sheet-cut-harvest').first().click();
  await page.getByTestId('harvest-cancel').click();
  await expect(page.getByTestId('cut-today')).toBeVisible();
  await expect(page.getByTestId('sheet-cut')).toHaveCount(0);
  expect((await rowsOf(page, 'job_harvest')).length).toBe(before);
});

test('escape attempt: waiting, unknown and re-entry plantings have no «Κοπή» button in the sheet', async ({ page }) => {
  await seasonDemo(page);
  await openList(page);
  const groups = await page.getByTestId('sheet-group').evaluateAll((gs) => gs.map((g) => ({
    head: g.querySelector('h3')!.textContent ?? '', rows: g.querySelectorAll('.ds-row, [data-testid="list-row"], .sheet-cut-row, button:not([data-testid="sheet-cut-harvest"])').length, buttons: g.querySelectorAll('[data-testid="sheet-cut-harvest"]').length })));
  const held = groups.filter((g) => g.buttons === 0);
  expect(held.length, 'the season Demo has held or unknown plantings').toBeGreaterThan(0);
  expect(groups.filter((g) => g.buttons > 0).length, 'only the free group records').toBe(1);
  for (const g of held) expect(g.rows, `«${g.head}» still lists its plantings`).toBeGreaterThan(0);
});

test('escape attempt: when the spray records cannot be read, the sheet offers no «Κοπή» button', async ({ page }) => {
  // the same break as rei-cut-read-failed.spec.ts (hata-130): the browser refuses every read of job_spray, from the test side only
  await page.addInitScript(() => {
    for (const [proto, names] of [[IDBIndex.prototype, ['getAll', 'openCursor', 'openKeyCursor', 'get', 'count']], [IDBObjectStore.prototype, ['getAll', 'openCursor', 'get', 'count']]] as const) {
      const p = proto as unknown as Record<string, (...a: unknown[]) => unknown>;
      for (const m of names) { const orig = p[m]!; p[m] = function (this: { objectStore?: { name: string }; name: string }, ...a: unknown[]) { if (sessionStorage.getItem('__breakRead') === '1' && (this.objectStore ?? this).name === 'job_spray') throw new DOMException('read refused by the test', 'UnknownError'); return orig.apply(this, a); }; }
    }
  });
  await seasonDemo(page);
  await page.evaluate(() => sessionStorage.setItem('__breakRead', '1'));
  await page.reload();
  await expect(page.getByTestId('cut-today')).toBeVisible();
  await page.getByTestId('num-cut').click();
  await expect(page.getByTestId('sheet-cut')).toBeVisible();
  await expect(page.getByTestId('sheet-cut').getByTestId('sheet-unreadable-read')).toBeVisible();
  await expect(page.getByTestId('sheet-cut-harvest')).toHaveCount(0);
});
