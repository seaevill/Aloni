import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { openCutList } from './helpers/cut-list';
import { boxAtRest } from './helpers/settle';

// hata-46: the plantings listed in a crop's sheet on Σήμερα used to look like rows and do nothing. A row is a real button (44 px) that opens the SAME planting sheet the crop page opens
// (field, area, status); Back or close returns to the crop sheet, and one more close to Σήμερα. The plain Demo's plantings have a typed area (no «unknown»).
type L = 'el' | 'tr' | 'en';
const SPINACH = { el: 'Σπανάκι', tr: 'Ispanak', en: 'Spinach' } as const;
const UNKNOWN = { el: 'έκταση: άγνωστη', tr: 'alan: bilinmiyor', en: 'area: unknown' } as const;
const UNIT = { el: 'στρ.', tr: 'dönüm', en: 'str.' } as const;

async function toToday(page: Page, lang: L, season: boolean): Promise<void> {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.addInitScript((l) => { try { localStorage.setItem('lang', l); } catch { /* ignore */ } }, lang);
  await fixClock(page);
  await iphone(page);
  if (season) {
    await openSettings(page);
    await loadDemoAndSettle(page, 'demo-season-load');
    await expect(page.getByTestId('demo-banner')).toBeVisible();
    await page.locator('nav.tabs [data-tab="today"]').click();
  } else await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();      // hata-115: the Demo load has finished (a farm switch closes an open sheet and rebuilds the screen)
  await (await openCutList(page)).getByTestId('cut').filter({ hasText: SPINACH[lang] }).first().click();
  await expect(page.getByTestId('sheet-crop')).toBeVisible();
}

for (const season of [false, true]) {
  for (const lang of ['el', 'tr', 'en'] as const) {
    test(`${season ? 'season Demo' : 'plain Demo'} · ${lang}: a planting row in the crop sheet opens the planting sheet; Back returns to the crop sheet`, async ({ page }) => {
      await toToday(page, lang, season);
      const rows = page.getByTestId('sheet-crop').locator('button.ds-row');
      await expect(rows.first()).toBeVisible();
      const count = await rows.count();
      expect(count).toBeGreaterThan(0);
      for (let i = 0; i < count; i += 1) {
        const box = await boxAtRest(rows.nth(i));
        expect(box.height, 'a tappable row is at least 44 px').toBeGreaterThanOrEqual(44);
        await expect(rows.nth(i).locator('.ds-row-chevron'), 'chevron like other tappable rows').toHaveCount(1);
        await expect(rows.nth(i), 'the Demo plantings have an area').not.toContainText(UNKNOWN[lang]);
      }
      const field = (await rows.first().locator('.ds-row-title').innerText()).trim();
      await rows.first().click();
      const planting = page.getByTestId('planting');
      await expect(planting).toBeVisible();
      await expect(page.getByTestId('sheet-crop')).toHaveCount(0);
      await expect(planting.locator('h2')).toHaveText(field);                                   // the field name
      await expect(planting.locator('p.muted').first()).toContainText(UNIT[lang]);               // the area
      await expect(planting.locator('p.muted').first()).not.toContainText(UNKNOWN[lang]);
      await expect(planting.getByTestId('crop-sketch')).toBeVisible();
      await page.goBack();                                                                        // the browser's Back returns to where the user was: the crop sheet
      await expect(page.getByTestId('sheet-crop')).toBeVisible();
      await expect(page.getByTestId('planting')).toHaveCount(0);
      await rows.first().click();
      await expect(page.getByTestId('planting')).toBeVisible();
      await page.getByTestId('sheet-close').click();                                              // the close button too
      await expect(page.getByTestId('sheet-crop')).toBeVisible();
      await page.getByTestId('sheet-close').click();                                              // and one more close leaves for Σήμερα
      await expect(page.getByTestId('sheet-crop')).toHaveCount(0);
      await expect((await openCutList(page)).getByTestId('cut').first()).toBeVisible();
    });
  }
}

test('the planting sheet address survives a reload; a planting id that does not exist says so and closes cleanly', async ({ page }) => {
  await toToday(page, 'el', false);
  await page.getByTestId('sheet-crop').locator('button.ds-row').first().click();
  await expect(page.getByTestId('planting')).toBeVisible();
  const field = (await page.getByTestId('planting').locator('h2').innerText()).trim();
  await expect.poll(() => page.evaluate(() => location.hash)).toMatch(/\/sheet\/planting\/[A-Za-z0-9_-]+$/);
  await page.reload();
  await expect(page.getByTestId('planting')).toBeVisible();
  await expect(page.getByTestId('planting').locator('h2')).toHaveText(field);
  await page.evaluate(() => { history.replaceState(history.state, '', '#/demo/today/sheet/planting/no-such-planting'); });      // hata-44: a typed fragment (location.hash = …) fires popstate, which closes the open sheet, and the address now follows that close at once; the test used to reload before it did. replaceState types the address without that step.
  await page.reload();
  await expect(page.getByTestId('sheet-notfound')).toBeVisible();
  await page.getByTestId('sheet-close').click();
  await expect(page.getByTestId('sheet-notfound')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => location.hash)).not.toContain('/sheet/');
});
