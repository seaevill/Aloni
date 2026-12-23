import { expect, test } from '@playwright/test';
import { fixClock } from './helpers/clock';

// Field Atelier P0 (2026-11-24): ivory canvas and warm-white cards from the tokens, the bottom bar's leaf marker on the current tab, and Σήμερα in the order the handoff asks for:
// what needs attention first (urgent card, the numbers, the two capture buttons), the day's work next, the weather as a quiet card after it. Nothing is removed: every test id stays.
test('Σήμερα (Demo, 375 px): urgent card, the cut number and both capture buttons are on the first screen; the weather comes after the day\'s work; nothing overflows sideways', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await fixClock(page);
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  const first = (id: string) => page.getByTestId(id).first();
  for (const id of ['urgent', 'num-cut', 'spray-open', 'harvest-open']) {      // dv-11: the 7-day number moved to Παραγγελίες; the cut number is the header of the Κοπή block
    const box = await first(id).boundingBox();
    expect(box, id).not.toBeNull();
    expect(box!.y + box!.height, `${id} is inside the first screen`).toBeLessThanOrEqual(812 - 72);   // above the 72 px bottom bar
  }
  const y = async (id: string) => (await first(id).boundingBox())!.y;
  expect(await y('weather-strip')).toBeLessThan(await y('tasks-counts'));                            // dv-7: the conditions card comes first, before the day's work
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  const colors = await page.evaluate(() => ({ canvas: getComputedStyle(document.body).backgroundColor, card: getComputedStyle(document.querySelector('.cut-card')!).backgroundColor }));
  expect(colors.canvas).toBe('rgb(244, 243, 238)');                                                  // --c-bg #F4F3EE (design v2 PLAN §3, dv-3)
  expect(colors.card).toBe('rgb(255, 255, 255)');                                                    // --c-surface #FFFFFF (dv-3)
  const marker = await page.evaluate(() => { const b = document.querySelector('nav.tabs [aria-current="page"]')!; const s = getComputedStyle(b, '::before'); return [s.content, getComputedStyle(b.querySelector('.ico')!).backgroundColor]; });
  expect(['none', 'normal']).toContain(marker[0]);                                                   // dt-1 (61): the leaf bar on the top edge is gone, the lime pill is the one marker of the current tab
  expect(marker[1]).toBe('rgb(20, 32, 26)');                                                         // dv-30b: the pill is dark ink (dv-14: brand tint)
  await page.getByTestId('harvest-open').click();                                                     // harvest capture: one tap from here
  await expect(page.getByTestId('harvest-crates')).toBeVisible();
});
