import { expect, test, type Page } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { iphone } from './helpers/iphone';
import { settleLayout } from './helpers/settle';
import { goTab, openSettings } from './helpers/tabs';

// hata-185 (safety rule 2): on a short screen, or at large text, the re-entry card of «Σήμερα» must lie inside the first screen, above the tab bar.
// Since #1426 the card follows the cut card. Before the fix (CI WebKit, 8490c525) 320×568 and 320×667 at 125 % failed; local Chromium failed all three.
const MORNING = '2026-11-16T05:30:00Z';
const CASES = [
  { width: 320, height: 568, size: 100 },
  { width: 375, height: 667, size: 125 },
  { width: 320, height: 667, size: 125 },
];

async function openSeasonToday(page: Page, width: number, height: number, size: number): Promise<void> {
  await fixClock(page, MORNING);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await page.setViewportSize({ width, height });
  await page.evaluate((s) => { document.documentElement.style.fontSize = `${s}%`; }, size);
  await goTab(page, 'today');
  // the cut block comes after a later read and pushes the card down: measure only once it is there and the card is still
  await expect(page.getByTestId('cut-today')).toBeVisible();
  await expect(page.getByTestId('rei-line').first()).toBeVisible();
  await settleLayout(page, 'rei-today');
}

for (const { width, height, size } of CASES) {
  test(`hata-185: the re-entry card is on the first screen of «Σήμερα» at ${width}×${height}, ${size} % text`, async ({ page }) => {
    test.setTimeout(120_000);
    await openSeasonToday(page, width, height, size);
    await page.evaluate(() => window.scrollTo(0, 0));
    const at = await page.evaluate(() => ({
      bar: document.querySelector('nav.tabs')!.getBoundingClientRect().top,
      cards: [...document.querySelectorAll('[data-testid="rei-line"]')].map((c) => { const r = c.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom) }; }),
    }));
    expect(at.cards.length, 'the Demo season has a re-entry line').toBeGreaterThan(0);
    for (const c of at.cards) {
      expect.soft(c.top, `top of the card (tab bar at ${Math.round(at.bar)})`).toBeGreaterThanOrEqual(0);
      expect.soft(c.bottom, `bottom of the card (tab bar at ${Math.round(at.bar)})`).toBeLessThanOrEqual(Math.floor(at.bar));
    }
  });
}

// hata-185: at normal size the drawn order stays (cut card first); where the card is raised it sits above «Κοπή σήμερα»
for (const { width, height, size, first } of [
  { width: 375, height: 667, size: 100, first: false },
  { width: 320, height: 667, size: 100, first: false },
  { width: 375, height: 667, size: 125, first: true },
  { width: 320, height: 568, size: 100, first: true },
]) {
  test(`hata-185: order of the re-entry and cut cards at ${width}×${height}, ${size} % text`, async ({ page }) => {
    test.setTimeout(120_000);
    await openSeasonToday(page, width, height, size);
    const order = await page.evaluate(() => {
      const rei = document.querySelector('[data-testid="rei-today"]')!;
      const cut = document.querySelector('[data-testid="cut-today"]')!;
      return (rei.compareDocumentPosition(cut) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
    });
    expect(order, 're-entry card before the cut card').toBe(first);
    await expect(page.getByTestId('rei-today'), 'drawn once').toHaveCount(1);
  });
}

// the toolbar of the browser and the keyboard change the height alone: the card must not move while the screen is open
test('hata-185: a change of height alone does not move the card', async ({ page }) => {
  test.setTimeout(120_000);
  await openSeasonToday(page, 375, 667, 100);
  await page.setViewportSize({ width: 375, height: 548 });
  await settleLayout(page, 'rei-today');
  await expect(page.getByTestId('today-rei-first')).toHaveCount(0);
  await page.setViewportSize({ width: 320, height: 548 });
  await expect(page.getByTestId('today-rei-first'), 'a new width is looked at again').toHaveCount(1);
});
