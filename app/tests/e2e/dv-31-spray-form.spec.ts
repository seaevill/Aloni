import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';

// dv-31: the spraying form on the new layout. Presentation only: the dose text, the unit, the label gates and the waiting periods are untouched (spray.spec, labeluse.spec, hata-53, no-choosing keep proving that).
async function openSpray(page: Page, width: number): Promise<void> {
  await iphone(page);
  await page.setViewportSize({ width, height: 700 });
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.getByTestId('spray-open').click();
  await expect(page.getByTestId('spray-save')).toBeVisible();
}

test.describe('375 px', () => {
  test.use({ viewport: { width: 375, height: 700 } });

  test('the plantings sit under their field heading, one heading per field', async ({ page }) => {
    await openSpray(page, 375);
    const groups = page.locator('[data-testid="spray-plantings"] .spray-field');
    const n = await groups.count();
    expect(n).toBeGreaterThan(1);
    const heads: string[] = [];
    for (let i = 0; i < n; i += 1) {
      const head = (await groups.nth(i).locator('h3').innerText()).trim();
      heads.push(head);
      const tiles = groups.nth(i).getByTestId('spray-planting');
      expect(await tiles.count()).toBeGreaterThan(0);
      for (const label of await tiles.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') ?? ''))) expect(label, 'the full «crop · field» stays the name of the tile').toContain(head);
      for (const text of await tiles.allInnerTexts()) expect(text, 'under a heading the tile is the crop, not «crop · field»').not.toContain(head);
    }
    expect(new Set(heads).size, 'every field once').toBe(n);
  });

  test('the chosen unit shows inside the dose box and the typed dose is kept exactly', async ({ page }) => {
    await openSpray(page, 375);
    const dose = page.getByTestId('spray-dose');
    await dose.fill('0,0125');
    await expect(page.getByTestId('spray-unit-shown')).toHaveText('');   // nothing is chosen for the owner
    await page.getByTestId('spray-units').getByRole('button', { name: 'g/στρ.', exact: true }).click();
    await expect(page.getByTestId('spray-unit-shown')).toHaveText('g/στρ.');
    await expect(dose).toHaveValue('0,0125');                              // never rounded, never reformatted
    const inside = await page.evaluate(() => {
      const box = document.querySelector('[data-testid="spray-dose"]')!.getBoundingClientRect();
      const u = document.querySelector('[data-testid="spray-unit-shown"]')!.getBoundingClientRect();
      return u.left >= box.left && u.right <= box.right && u.top >= box.top && u.bottom <= box.bottom;
    });
    expect(inside, 'the unit is drawn inside the dose box').toBe(true);
    await page.getByTestId('spray-units').getByRole('button', { name: 'ml/στρ.', exact: true }).click();
    await expect(page.getByTestId('spray-unit-shown')).toHaveText('ml/στρ.');   // follows the chip: it is never a stale unit
  });

  test('a tile with a sowing date takes two columns, so «Σάβ 28 Νοε» is never broken', async ({ page }) => {
    await openSpray(page, 375);
    const dated = page.locator('[data-testid="spray-planting"].dated');
    expect(await dated.count(), 'the Demo has two plantings of one crop in one field').toBeGreaterThan(0);
    for (const w of await dated.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width))) expect(w).toBeGreaterThan(200);
  });

  test('no bottom tabs inside the form', async ({ page }) => {
    await openSpray(page, 375);
    await expect(page.locator('nav.tabs')).toBeHidden();
  });
});

for (const width of [320, 375, 390]) {
  test(`the sticky save button covers no tile once the tile is brought into view (${width} px)`, async ({ page }) => {
    await openSpray(page, width);
    const tiles = page.locator('.spray-v2 .spray-choices button:not([disabled])');
    const n = await tiles.count();
    expect(n).toBeGreaterThan(10);
    for (let i = 0; i < n; i += 1) {
      const tile = tiles.nth(i);
      await tile.evaluate((e) => e.scrollIntoView({ block: 'center' }));
      const r = await tile.evaluate((e) => {
        const b = e.getBoundingClientRect(); const s = document.querySelector('[data-testid="spray-save"]')!.getBoundingClientRect();
        const hit = (x: number, y: number) => { const el = document.elementFromPoint(x, y); return !!el && (el === e || e.contains(el)); };
        return { overlap: b.left < s.right && s.left < b.right && b.top < s.bottom && s.top < b.bottom, hits: hit(b.left + 4, b.top + 4) && hit(b.right - 4, b.bottom - 4) && hit(b.left + b.width / 2, b.top + b.height / 2), wide: document.documentElement.scrollWidth > innerWidth };
      });
      expect(r.overlap, `tile ${i} meets the save button`).toBe(false);
      expect(r.hits, `tile ${i} is covered by something`).toBe(true);
      expect(r.wide, 'no sideways scroll').toBe(false);
    }
  });
}
