import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openOrders, openSettings } from './helpers/tabs';

// QUEUE 34e: with the season Demo every number on Σήμερα opens its source sheet and the source agrees with the number.
test('season Demo: each Σήμερα count opens its source, and the totals agree', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const errors = await iphone(page);
  await openSettings(page);
  await page.getByTestId('demo-season-load').click();
  await expect(page.locator('nav.tabs [data-tab="today"]')).toHaveAttribute('aria-current', 'page');      // ev-48: a finished load opens Σήμερα of the Demo farm
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
  const sheet = page.locator('[data-testid^="sheet-"]').first();
  const close = async () => { await page.getByTestId('sheet-close').first().click(); await expect(sheet).toHaveCount(0); };
  const tiles = ['kpi-parcels', 'kpi-crops', 'today-cut7-big', 'num-cut'];          // dv-6: the field and crop counts sit in the Χωράφια / Φυτά list headers, the 28-day sheet opens from the 7-day one
  for (const id of tiles) {
    if (id === 'kpi-parcels') await page.locator('nav.tabs [data-tab="parcels"]').click();
    if (id === 'kpi-crops') await page.locator('nav.tabs [data-tab="crops"]').click();
    if (id === 'today-cut7-big') await openOrders(page, 'store');      // dv-11: the 7-day number sits on Παραγγελίες
    if (id === 'num-cut') { await page.locator('nav.tabs [data-tab="today"]').click(); await page.waitForTimeout(800); }      // the counts are read from the rows after the tab opens
    const tile = page.getByTestId(id); await expect(tile, id).toBeVisible();
    const number = (await tile.locator('strong, .ds-bignum-value').first().innerText()).replace(/\D+/g, ' ').trim().split(' ')[0]!;
    await tile.click();
    await expect(sheet, `${id} opens a source`).toBeVisible();
    await page.waitForTimeout(600);                                                  // the source reads its rows after it opens
    if (id === 'kpi-parcels') { expect(number).toBe('7'); for (const name of ['Μεγάλος Κάμπος', 'Λάκκα', 'Πευκάκια', 'Ανατολικό', 'Κοντά στο Ρέμα', 'Ράχη', 'Μικρό Περιβόλι']) await expect(sheet).toContainText(name); }
    else if (id === 'kpi-crops') await expect.poll(async () => ((await sheet.innerText()).match(/φυτεύσεις/g) ?? []).length, { message: 'one source row per counted crop' }).toBe(Number(number));
    else if (id === 'num-cut') {
      // The big number counts PLANTINGS that are free to cut; the held and unknown ones are named beside it. Read both from the rows of the sheet (a substring check passed only while a digit happened to sit in some date).
      const groups = await sheet.locator('[data-testid="sheet-group"]').evaluateAll((els) => els.map((el) => ({ head: el.querySelector('h3')?.textContent ?? '', rows: el.querySelectorAll('[data-testid="cut"]').length })));
      const free = groups.filter((g) => g.head === 'Χωρίς αναμονή').reduce((a, g) => a + g.rows, 0);
      const others = groups.filter((g) => g.head !== 'Χωρίς αναμονή').reduce((a, g) => a + g.rows, 0);
      expect(groups.length, `${id}: the sheet has its groups`).toBeGreaterThan(0);
      expect(String(free), `${id}: free plantings in the source`).toBe(number);
      if (others > 0) expect(await page.getByTestId('cut-today').getByTestId('today-held').innerText(), `${id}: held plantings in the source`).toContain(String(others));
    } else expect(await sheet.innerText(), `${id}: the source shows ${number}`).toContain(number);
    await close();
  }
  expect(errors).toEqual([]);
});
