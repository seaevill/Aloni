import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// dv-5: with the full-season Demo, no serious or critical axe finding on the five tabs, the weather sheet, a product sheet and a crop page (fertiliser plan); links and buttons take the text colour;
// one focus ring everywhere; the sheet body can be reached with the keyboard.
async function season(page: Page): Promise<void> {
  await page.setViewportSize({ width: 375, height: 812 });
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
}
const serious = async (page: Page, at: string): Promise<string[]> => (await new AxeBuilder({ page }).analyze()).violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${at}: ${v.id} (${v.impact})`);

test('axe: no serious finding on the tabs, the weather sheet, a product sheet and a crop page', async ({ page }) => {
  test.setTimeout(120_000);
  await season(page);
  const bad: string[] = [];
  for (const tab of ['today', 'crops', 'parcels', 'stock', 'more']) { await goTab(page, tab); await page.waitForTimeout(300); bad.push(...await serious(page, tab)); }
  await goTab(page, 'today');
  await page.getByTestId('weather-strip').click();
  await expect(page.getByTestId('sheet-weather')).toBeVisible();
  bad.push(...await serious(page, 'weather sheet'));
  await page.getByTestId('sheet-close').click();
  await goTab(page, 'stock');
  await page.getByTestId('product-info').first().click();
  await expect(page.getByTestId('product-source')).toBeVisible();
  bad.push(...await serious(page, 'product sheet'));
  await page.getByTestId('sheet-close').click();
  await goTab(page, 'crops');
  await page.getByTestId('crop-open').filter({ hasText: 'Σπανάκι' }).first().click();
  await expect(page.getByTestId('crop-status')).toBeVisible();
  bad.push(...await serious(page, 'crop page'));
  await page.getByTestId('detail-planting').first().click();                 // dv-18: the planting sheet holds the fertiliser plan
  await expect(page.getByTestId('fert-plan').first()).toBeVisible();
  bad.push(...await serious(page, 'planting sheet'));
  expect(bad).toEqual([]);
});

test('base elements: a link and a plain button take the text colour; the focus ring is one 2 px line; the sheet body can be focused', async ({ page }) => {
  await season(page);
  const got = await page.evaluate(() => {
    const main = document.querySelector('main')!;
    const a = document.createElement('a'); a.href = '#x'; a.textContent = 'link';
    const b = document.createElement('button'); b.textContent = 'plain';
    main.append(a, b);
    return { body: getComputedStyle(document.body).color, a: getComputedStyle(a).color, b: getComputedStyle(b).color };
  });
  expect(got.a).toBe(got.body);                                // no UA blue
  expect(got.b).toBe(got.body);                                // no UA black
  await page.getByRole('button', { name: 'plain' }).focus();
  await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab');
  const ring = await page.evaluate(() => { const s = getComputedStyle(document.activeElement!); return [s.outlineStyle, s.outlineWidth]; });
  expect(ring[0]).toBe('solid');
  expect(ring[1]).toBe('2px');
  await goTab(page, 'today');
  await page.getByTestId('weather-strip').click();
  await expect(page.locator('.ds-sheet-body')).toHaveAttribute('tabindex', '0');
});
