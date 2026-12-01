import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';

// dv-38b (Bora, 2026-12-01: «Aslında bu. tasarım çok güzel modern ve şık duruyor»): the parcel page takes the mockup's look. The drawing is a full-width page header with the crops' names on it, the key facts sit under it,
// and every Φυτεύσεις row starts with the crop's drawing (32 px) and carries its status (the app's own words) as a chip with a drawn icon. Visual only: same records, same texts.
const STATUS_WORDS = ['Προγραμματισμένη', 'Σε ανάπτυξη', 'Σε συγκομιδή', 'Ολοκληρώθηκε'];

for (const width of [320, 375]) {
  test.describe(`${width} px`, () => {
    test.use({ viewport: { width, height: 812 } });

    test('the drawing is a full-width header, the crops are named ON it, the facts sit under it', async ({ page }) => {
      await seasonParcel(page);
      const key = page.getByTestId('detail-key');
      const sketch = key.getByTestId('parcel-sketch');
      await expect(sketch).toBeVisible();
      const s = (await sketch.boundingBox())!;
      expect(s.width, 'the drawing runs the full width of the page').toBeGreaterThanOrEqual(width - 36);
      const h1 = (await key.getByRole('heading', { level: 1 }).boundingBox())!;
      expect(h1.height, 'the parcel name stays on one line (never broken inside a word); the area drops under it instead').toBeLessThan(48);
      expect(s.y + s.height, 'the name and the facts come under the drawing').toBeLessThanOrEqual(h1.y + 1);
      const labels = sketch.getByTestId('sketch-label');
      const markers = sketch.getByTestId('sketch-marker');
      const marks = await sketch.getByTestId('sketch-mark').count();
      expect(marks, 'the Demo field has plantings drawn').toBeGreaterThan(1);
      const legend = page.getByTestId('sketch-legend-item');
      await expect.poll(async () => (await labels.count()) + (await markers.count()), 'every planting is on the drawing once: a name pill, or a numbered circle').toBe(marks);
      expect(await legend.count(), 'every numbered circle has its legend item').toBe(await markers.count());
      expect(await sketch.locator('text[textLength]').count(), 'no name is squeezed').toBe(0);
      const names = (await page.getByTestId('planting-sketch-label').allInnerTexts()).map((x) => x.trim());
      const drawn = (await markers.allTextContents()).map((x) => x.trim());
      const listed = (await page.getByTestId('sketch-legend-num').allTextContents()).map((x) => x.trim());
      expect(drawn, 'the legend numbers are the numbers on the drawing, 1, 2, 3 in order').toEqual(listed);
      expect(drawn).toEqual(drawn.map((_, i) => String(i + 1)));
      for (const l of await labels.all()) {
        const name = ((await l.textContent()) ?? '').trim();
        expect(name, 'a label is a crop name').not.toBe('');
        expect(names.some((n) => n.startsWith(name)), `«${name}» is one of the plantings below`).toBe(true);
        const b = (await l.boundingBox())!;
        expect(b.x, `«${name}» stays inside the drawing (left)`).toBeGreaterThanOrEqual(s.x - 1);
        expect(b.x + b.width, `«${name}» stays inside the drawing (right)`).toBeLessThanOrEqual(s.x + s.width + 1);
      }
      for (const l of await legend.all()) {
        const name = ((await l.textContent()) ?? '').trim().replace(/^\d+/, '');
        expect(names.some((n) => n.startsWith(name)), `legend «${name}» is one of the plantings below`).toBe(true);
        await expect(l.locator('svg.ds-crop')).toHaveCount(1);
      }
      if (await page.getByTestId('sketch-rest').count()) await expect(page.getByTestId('sketch-rest')).toHaveText('Χωρίς φύτευση');   // the light strip is the ground no planting covers, in the app's own words
      expect(await page.evaluate(() => document.documentElement.scrollWidth), 'no sideways scroll').toBeLessThanOrEqual(width);
    });

    test('every Φυτεύσεις row starts with the crop drawing (32 px) and carries the status as a chip with a drawn icon', async ({ page }) => {
      await seasonParcel(page);
      const rows = page.getByTestId('detail-planting');
      const n = await rows.count();
      expect(n).toBeGreaterThan(1);
      for (let i = 0; i < n; i += 1) {
        const row = rows.nth(i);
        const art = row.locator('svg.ds-crop');
        await expect(art, `row ${i} has a crop drawing`).toHaveCount(1);
        expect(Math.round((await art.boundingBox())!.width), 'the drawing is 32 px').toBe(32);
        expect((await art.boundingBox())!.x - (await row.boundingBox())!.x, 'at the start of the row').toBeLessThan(24);
        const chip = row.locator('.ds-chip');
        await expect(chip, `row ${i} has a status chip`).toHaveCount(1);
        await expect(chip.locator('svg[data-icon]')).toHaveCount(1);
        const word = ((await chip.textContent()) ?? '').trim();
        expect(STATUS_WORDS, `«${word}» is one of the app's own status words`).toContain(word);
        await expect(row.locator('small'), 'the status is said once, in the chip').not.toContainText(word);
      }
    });
  });
}

test('reachability: a planting row still opens its crop page', async ({ page }) => {
  await seasonParcel(page);
  await page.getByTestId('detail-planting').first().click();
  await expect(page.getByTestId('crop-detail')).toBeVisible();
});

async function seasonParcel(page: Page): Promise<void> {
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await page.getByTestId('demo-season-load').click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await goTab(page, 'parcels');
  await page.getByTestId('parcel-open').filter({ hasText: 'Πευκάκια' }).first().click();
  await expect(page.getByTestId('parcel-detail')).toBeVisible();
  await expect(page.getByTestId('kaek-card')).toBeVisible();
}
