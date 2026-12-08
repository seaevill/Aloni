import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// dv-38c (Bora, 2026-12-01: «Aslında bu. tasarım çok güzel modern ve şık duruyor»): the crop page takes the mockup's look, as Σήμερα (dv-38a) and the parcel page (dv-38b) did. Every Φυτεύσεις row starts with the
// crop's drawing (32 px) and carries its status (the app's own words) as a chip with a drawn icon. Visual only: same records, same texts, same reachability.
const STATUS_WORDS = ['Προγραμματισμένη', 'Σε ανάπτυξη', 'Σε συγκομιδή', 'Ολοκληρώθηκε'];

for (const width of [320, 375]) {
  test.describe(`${width} px`, () => {
    test.use({ viewport: { width, height: 812 } });

    test('every Φυτεύσεις row starts with the crop drawing (32 px) and carries the status as a chip with a drawn icon', async ({ page }) => {
      await seasonCrop(page);
      const rows = page.getByTestId('detail-planting');
      const n = await rows.count();
      expect(n, 'the Demo spinach is planted on two fields').toBe(2);
      for (let i = 0; i < n; i += 1) {
        const row = rows.nth(i);
        const box = (await row.boundingBox())!;
        const art = row.locator('svg.ds-crop');
        await expect(art, `row ${i} has a crop drawing`).toHaveCount(1);
        const a = (await art.boundingBox())!;
        expect(Math.round(a.width), 'the drawing is 32 px').toBe(32);
        expect(a.x - box.x, 'at the start of the row').toBeLessThan(24);
        const chip = row.locator('.ds-chip');
        await expect(chip, `row ${i} has a status chip`).toHaveCount(1);
        await expect(chip.locator('svg[data-icon]')).toHaveCount(1);
        const word = ((await chip.textContent()) ?? '').trim();
        expect(STATUS_WORDS, `«${word}» is one of the app's own status words`).toContain(word);
        const c = (await chip.boundingBox())!;
        expect(c.x + c.width, 'the chip stays inside the row (never clipped)').toBeLessThanOrEqual(box.x + box.width - 8);
        expect((await chip.locator('> span').last().boundingBox())!.height, 'the status word is one line').toBeLessThan(24);
        await expect(row.locator('small').first(), 'the status is said once, in the chip').not.toContainText(word);
        expect(((await row.locator('strong').first().boundingBox())!).height, 'the field name is one line, never broken inside a word').toBeLessThan(28);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth), 'no sideways scroll').toBeLessThanOrEqual(width);
    });

    test('nothing was dropped: the field, the area and date, the last spray and the wait are still on every row, and a row still opens its planting sheet', async ({ page }) => {
      await seasonCrop(page);
      const rows = page.getByTestId('detail-planting');
      for (let i = 0; i < (await rows.count()); i += 1) {
        const row = rows.nth(i);
        await expect(row.locator('strong'), 'the field name').not.toHaveText('');
        await expect(row.locator('small').first(), 'the area and the date').toContainText(/στρ\./);
        await expect(row.getByTestId('planting-wait'), 'the wait line').not.toHaveText('');
      }
      await rows.first().click();
      const sheet = page.getByTestId('planting');
      await expect(sheet.getByTestId('crop-sketch')).toBeVisible();
      await expect(sheet.getByTestId('crop-weather-open')).toBeVisible();
    });
  });
}

async function seasonCrop(page: Page): Promise<void> {
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await goTab(page, 'crops');
  await page.getByTestId('crop-open').filter({ hasText: 'Σπανάκι' }).first().click();
  await expect(page.getByTestId('crop-detail')).toBeVisible();
}
