import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';

// QUEUE 34e: with the season Demo every number on Σήμερα opens its source sheet and the source agrees with the number.
test('season Demo: each Σήμερα count opens its source, and the totals agree', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const errors = await iphone(page);
  await openSettings(page);
  await page.getByTestId('demo-season-load').click();
  await expect(page.getByText('Η επίδειξη φορτώθηκε.')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
  const sheet = page.locator('[data-testid^="sheet-"]').first();
  const close = async () => { await page.getByTestId('sheet-close').first().click(); await expect(sheet).toHaveCount(0); };
  const tiles = ['kpi-parcels', 'kpi-crops', 'today-cut7-big', 'today-cut28', 'today-canharvest'];
  for (const id of tiles) {
    const tile = page.getByTestId(id); await expect(tile, id).toBeVisible();
    const number = (await tile.locator('strong, .ds-bignum-value').first().innerText()).replace(/\D+/g, ' ').trim().split(' ')[0]!;
    await tile.click();
    await expect(sheet, `${id} opens a source`).toBeVisible();
    await page.waitForTimeout(600);                                                  // the source reads its rows after it opens
    if (id === 'kpi-parcels') { expect(number).toBe('7'); for (const name of ['Μεγάλος Κάμπος', 'Λάκκα', 'Πευκάκια', 'Ανατολικό', 'Κοντά στο Ρέμα', 'Ράχη', 'Μικρό Περιβόλι']) await expect(sheet).toContainText(name); }
    else if (id === 'kpi-crops') await expect.poll(async () => ((await sheet.innerText()).match(/φυτεύσεις/g) ?? []).length, { message: 'one source row per counted crop' }).toBe(Number(number));
    else if (id === 'today-canharvest') {
      // The tile counts PARCELS (every growing planting free / at least one held or unknown); the sheet lists plantings by parcel. The count is never written in the sheet, so read it from the rows:
      // a substring check passed only while a digit of the number happened to sit in some date on the sheet (it broke on 29 Nov, when no date had a «2»).
      const groups = await sheet.locator('[data-testid="sheet-group"]').evaluateAll((els) => els.map((el) => ({ head: el.querySelector('h3')?.textContent ?? '', parcels: [...el.querySelectorAll('.ds-row-meta')].map((m) => m.textContent ?? '') })));
      const heldParcels = new Set(groups.filter((g) => g.head !== 'Χωρίς αναμονή').flatMap((g) => g.parcels));
      const freeParcels = new Set(groups.filter((g) => g.head === 'Χωρίς αναμονή').flatMap((g) => g.parcels).filter((n) => !heldParcels.has(n)));
      expect(groups.length, `${id}: the sheet has its groups`).toBeGreaterThan(0);
      expect(String(freeParcels.size), `${id}: free parcels in the source`).toBe(number);
      expect(await tile.innerText(), `${id}: held parcels in the source`).toContain(String(heldParcels.size));
    } else expect(await sheet.innerText(), `${id}: the source shows ${number}`).toContain(number);
    await close();
  }
  expect(errors.filter((e) => !/icon-192|net::ERR/.test(e))).toEqual([]);
});
