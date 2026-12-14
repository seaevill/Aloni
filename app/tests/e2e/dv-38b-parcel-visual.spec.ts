import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { settleHistory } from './helpers/sheet';
import { loadDemoAndSettle } from './helpers/demo';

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
      await expect.poll(() => rows.count(), 'the sheet has drawn its planting rows').toBeGreaterThan(1);   // count() does not wait: read at once, the slow WebKit run still had no rows (CI 49176758789, attempt 1: «Received: 0»)
      const n = await rows.count();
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

// dv-38c follow-up (bekçi on #894): a REAL field with TWO plantings of the SAME crop. Each planting is drawn once (a double drawing would show 3 or 4 names or circles), and the two branches of the labels
// are forced on purpose: strips too narrow for the name give numbered circles + a numbered legend; strips wide enough give name pills and no legend.
const BOUNDARY = { type: 'Polygon', coordinates: [[[23.35, 38], [23.352, 38], [23.352, 38.001], [23.35, 38.001], [23.35, 38]]] };

for (const [title, areas, circles] of [['too narrow for the name: numbered circles and a numbered legend', ['0,05', '0,06'], true], ['wide enough for the name: pills, no legend', ['0,5', '0,4'], false]] as const) {
  test(`two plantings of the same crop, each drawn once; strips ${title}`, async ({ page }) => {
    await realField(page, areas);
    const sketch = page.getByTestId('detail-key').getByTestId('parcel-sketch');
    await expect(sketch).toBeVisible();
    await expect(sketch.getByTestId('sketch-mark'), 'two plantings, two strips').toHaveCount(2);
    await expect.poll(async () => (await sketch.getByTestId('sketch-label').count()) + (await sketch.getByTestId('sketch-marker').count()), 'each planting is named once on the drawing, never twice').toBe(2);
    await expect(sketch.getByTestId('sketch-marker')).toHaveCount(circles ? 2 : 0);
    await expect(sketch.getByTestId('sketch-label')).toHaveCount(circles ? 0 : 2);
    await expect(page.getByTestId('sketch-legend-item')).toHaveCount(circles ? 2 : 0);
    if (circles) {
      await expect(sketch.getByTestId('sketch-marker')).toHaveText(['1', '2']);
      await expect(page.getByTestId('sketch-legend-num')).toHaveText(['1', '2']);
      for (const item of await page.getByTestId('sketch-legend-item').all()) await expect(item).toContainText('Σπανάκι');
    }
    await expect(page.getByTestId('planting-sketch-label'), 'both plantings are still listed below').toHaveCount(2);
  });
}

async function realField(page: Page, areas: readonly string[]): Promise<void> {
  const input = page.locator('main input.input');
  await fixClock(page);
  await iphone(page);
  await goTab(page, 'parcels');
  await page.getByTestId('empty-state').locator('button').click();
  await input.nth(0).fill('Κάτω Κάμπος'); await input.nth(1).fill('1');
  await page.getByTestId('parcel-save').click();
  await expect(page.getByTestId('toast')).toContainText('αποθηκεύτηκε');
  await settleHistory(page);                                                 // the saved form leaves with history.back(); later navigations must not meet it half done (hata-60)
  for (const [i, area] of areas.entries()) {
    await goTab(page, 'crops');
    await (i === 0 ? page.getByTestId('empty-state').locator('button') : page.getByTestId('planting-add')).click();
    await page.getByRole('button', { name: 'Κάτω Κάμπος' }).click(); await page.getByRole('button', { name: 'Σπανάκι' }).click();
    await input.nth(0).fill(area);
    await page.getByTestId('planting-save').click();
    await expect(page.getByTestId('planting-save')).toBeHidden();
  }
  await page.evaluate((boundary) => new Promise<void>((resolve, reject) => {   // the field's outline is drawn on the map in the app; here it is written straight into the stored row
    const open = indexedDB.open('aloni');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction('parcels', 'readwrite'); const store = tx.objectStore('parcels');
      const all = store.getAll();
      all.onsuccess = () => { for (const row of all.result) store.put({ ...row, boundary }); };
      tx.oncomplete = () => { open.result.close(); resolve(); };
      tx.onerror = () => reject(tx.error);
    };
  }), BOUNDARY);
  await page.reload();
  await goTab(page, 'parcels');
  await page.getByTestId('parcel-open').filter({ hasText: 'Κάτω Κάμπος' }).first().click();
  await expect(page.getByTestId('parcel-detail')).toBeVisible();
}

async function seasonParcel(page: Page): Promise<void> {
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await goTab(page, 'parcels');
  await page.getByTestId('parcel-open').filter({ hasText: 'Πευκάκια' }).first().click();
  await expect(page.getByTestId('parcel-detail')).toBeVisible();
  await expect(page.getByTestId('kaek-card')).toBeVisible();
}
