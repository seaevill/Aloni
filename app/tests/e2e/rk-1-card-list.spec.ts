import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// rk-1 (4c): in the drawing (docs/design/hedef-2026-12-14/img/simera.png) the dark weather block is followed by ONE list of cards that starts with «Κοπή σήμερα»;
// the re-entry, waiting and register cards come after it, before the record button. Order only: same words, same states, same buttons.
async function seasonDemo(page: Page, width: number, height: number): Promise<void> {
  await page.setViewportSize({ width, height });
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('rei-line').first()).toBeVisible();
  await expect(page.getByTestId('cut-head')).toBeVisible();
}

const ORDER = ['weather-strip', 'cut-head', 'today-held', 'rei-today', 'urgent', 'today-register', 'spray-open'];
/** The ids as they stand in the page (DOM = reading order for a screen reader) and as drawn (top edge). */
const orders = (page: Page) => page.evaluate((ids) => {
  const els = ids.map((id) => [id, document.querySelector(`[data-testid="${id}"]`)] as const).filter((x): x is readonly [string, Element] => x[1] !== null);
  return {
    dom: [...els].sort((a, b) => (a[1].compareDocumentPosition(b[1]) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1)).map((x) => x[0]),
    drawn: [...els].sort((a, b) => a[1].getBoundingClientRect().top - b[1].getBoundingClientRect().top).map((x) => x[0]),
  };
}, ORDER);

for (const [width, height] of [[320, 667], [375, 667], [430, 812]] as const) {
  test(`Σήμερα at ${width} px: the cut card is the first card, then re-entry, wait and register cards, then «Νέος ψεκασμός»`, async ({ page }) => {
    await seasonDemo(page, width, height);
    const o = await orders(page);
    expect(o.drawn).toEqual(ORDER);
    expect(o.dom, 'a screen reader hears the same order').toEqual(ORDER);
    await expect(page.getByTestId('conditions').getByTestId('rei-line'), 'the dark block holds the weather only').toHaveCount(0);
  });
}

// the move must not push the re-entry ban off the first screen of a small phone (the bottom bar counts as covering)
for (const width of [375, 430]) {
  test(`Σήμερα at ${width}×667: the first re-entry card is whole on the first screen`, async ({ page }) => {
    await seasonDemo(page, width, 667);
    const rei = (await page.getByTestId('rei-line').first().boundingBox())!;
    const bar = (await page.locator('nav.tabs').boundingBox())!;
    expect(rei.y + rei.height).toBeLessThanOrEqual(bar.y);
  });
}
