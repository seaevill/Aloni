import { expect, test, type Page } from '@playwright/test';
import { goTab } from './helpers/tabs';
import { iphone } from './helpers/iphone';

// dt-7: layout tidy (design council 2026-11-28, findings 40, 43, 44, 48, 53, 54). 375 px, Demo farm.
test.use({ viewport: { width: 375, height: 812 } });

async function demo(page: Page): Promise<void> {
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
}

/** Visible surfaces (a drop shadow: what makes a card look like a card) that sit inside another one: a card in a card. */
const nested = (page: Page): Promise<string[]> => page.evaluate(() => {
  const surface = (e: Element): boolean => { if (e.matches('.btn, .seg button, .badge, .chip, .quick-btn, .counter button')) return false; const cs = getComputedStyle(e); return cs.boxShadow !== 'none' && cs.display !== 'none'; };
  const out: string[] = [];
  for (const e of document.querySelectorAll('main *')) {
    if (!surface(e)) continue;
    const up = e.parentElement?.closest('main *');
    let p: Element | null | undefined = up;
    while (p && p.tagName !== 'MAIN') { if (surface(p)) { out.push(`${(e.className || e.tagName).toString().slice(0, 40)} in ${(p.className || p.tagName).toString().slice(0, 40)}`); break; } p = p.parentElement; }
  }
  return out;
});

test('40: no card inside a card: parcels, workers, stock, crop detail', async ({ page }) => {
  await demo(page);
  await goTab(page, 'parcels');
  await expect(page.getByTestId('parcel-open').first()).toBeVisible();
  expect(await nested(page), 'parcels').toEqual([]);
  await goTab(page, 'more');
  await page.getByTestId('open-workers').click();
  await expect(page.getByTestId('worker').first()).toBeVisible();
  expect(await nested(page), 'workers').toEqual([]);
  await goTab(page, 'stock');
  await expect(page.getByTestId('product').first()).toBeVisible();
  expect(await nested(page), 'stock').toEqual([]);
  await goTab(page, 'crops');
  await page.locator('.crop-card').first().click();
  await expect(page.getByTestId('detail-planting').first()).toBeVisible();
  expect(await nested(page), 'crop detail').toEqual([]);
});

test('43: the same role has the same weight: parcel, worker and crop names are all 700', async ({ page }) => {
  await demo(page);
  const weight = (loc: ReturnType<Page['locator']>) => loc.first().evaluate((e) => getComputedStyle(e).fontWeight);
  await goTab(page, 'parcels');
  const parcel = await weight(page.locator('[data-testid="parcel-open"] strong'));
  await goTab(page, 'crops');
  const crop = await weight(page.locator('.crop-card strong, .crop-card h3, .crop-card .crop-name').first());
  await goTab(page, 'more');
  await page.getByTestId('open-workers').click();
  const worker = await weight(page.locator('[data-testid="worker"] strong'));
  expect({ parcel, crop, worker }).toEqual({ parcel: '700', crop: '700', worker: '700' });
});

test('44: choice chips start-align their text in the job form', async ({ page }) => {
  await demo(page);
  await page.getByTestId('quick-open').click();
  await page.getByTestId('quick-job').click();
  const chip = page.locator('main .seg button').first();
  await expect(chip).toBeVisible();
  expect(['start', 'left']).toContain(await chip.evaluate((e) => getComputedStyle(e).textAlign));
});

test('48: wide buttons balance their lines (no single last word)', async ({ page }) => {
  await demo(page);
  await page.getByTestId('spray-open').click();
  const style = (sel: string) => page.locator(sel).first().evaluate((e) => { const cs = getComputedStyle(e); return cs.getPropertyValue('text-wrap-style') || cs.getPropertyValue('text-wrap'); });
  expect(await style('[data-testid="spray-save"]')).toBe('balance');
  expect(await style('[data-testid="spray-save-mix"]')).toBe('balance');
});

test('53: link buttons (.btn.quiet) are start-aligned: «Παροχή άρδευσης» on the parcel page', async ({ page }) => {
  await demo(page);
  await goTab(page, 'parcels');
  await page.getByTestId('parcel-open').first().click();
  await page.getByTestId('water-card').locator('summary').click();                       // Νερό is closed until tapped (dv-20)
  const q = page.getByTestId('water-flow-edit');
  await expect(q).toBeVisible();
  const st = await q.evaluate((e) => { const cs = getComputedStyle(e); return { ta: cs.textAlign, jc: cs.justifyContent }; });
  expect(['start', 'left']).toContain(st.ta);
  expect(st.jc, 'not centred').not.toMatch(/center|space/);
});

test('54: the language picker is a 2 × 2 grid (Hindi is not alone on a row)', async ({ page }) => {
  await demo(page);
  await goTab(page, 'more');
  const boxes = await page.locator('main section > .seg button').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top) }; }));
  expect(boxes).toHaveLength(4);
  expect(new Set(boxes.map((b) => b.x)).size).toBe(2);
  expect(new Set(boxes.map((b) => b.y)).size).toBe(2);
});
