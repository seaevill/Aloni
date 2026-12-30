import { expect, test } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { iphone } from './helpers/iphone';
import { settleLayout } from './helpers/settle';
import { goTab, openSettings } from './helpers/tabs';

// hata-185 (safety rule 2): on a short screen, or at large text, the re-entry card of «Σήμερα» must lie inside the first screen, above the tab bar.
// Since #1426 the card follows the cut card. Results differ by engine:
// local Chromium: all three cases fail (on 91c4363d, before #1426, all three pass);
// CI WebKit (8490c525): 320×568 and 320×667 at 125 % fail, 375×667 at 125 % passes. 91c4363d was not run in WebKit.
const MORNING = '2026-11-16T05:30:00Z';
const CASES = [
  { width: 320, height: 568, size: 100 },
  { width: 375, height: 667, size: 125 },
  { width: 320, height: 667, size: 125 },
];

for (const { width, height, size } of CASES) {
  test(`hata-185: the re-entry card is on the first screen of «Σήμερα» at ${width}×${height}, ${size} % text`, async ({ page }) => {
    test.setTimeout(120_000);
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
