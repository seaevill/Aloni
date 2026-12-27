import { expect, test, type Page } from '@playwright/test';
import { loadDemoAndSettle } from './helpers/demo';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';

// hata-181h (9), bekçi #1429 note 1: hata-181d stops a spraying card of the field's history at 8vw, but the date under it grew on with the text size,
// so at large text on a small phone the date was drawn LARGER than the spraying line it belongs to (320 px, 200 %: 28 px over 25.6 px).
const WIDTHS = [320, 340, 360, 375, 390, 430, 440];

/** Every spraying card of every field: [size of the line, size of its date, size of a plain `small` of the page (the date's size before the limit), words of the date outside the card]. */
async function walk(page: Page, lang: string, sun: boolean, sizes: number[], check: (rows: Array<[number, number, number, number]>, what: string) => void): Promise<number> {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.addInitScript((l) => localStorage.setItem('lang', l), lang);
  await iphone(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSettings(page); await loadDemoAndSettle(page, 'demo-season-load');
  await goTab(page, 'parcels');
  await expect(page.getByTestId('parcel-open').first()).toBeVisible();
  const fields = await page.getByTestId('parcel-open').count();
  let seen = 0;
  for (let i = 0; i < fields; i++) {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.getByTestId('parcel-open').nth(i).click();
    await expect(page.getByTestId('timeline-event').first()).toBeVisible();   // the history is read after the page is drawn
    const all = page.getByTestId('timeline-all');
    if (await all.count()) await all.evaluate((b) => (b as HTMLElement).click());
    seen += await page.locator('[data-testid="timeline-event"][data-kind="spray"]').count();
    for (const size of sizes) for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 667 });
      await page.evaluate(([s, sn]) => { document.documentElement.toggleAttribute('data-sun', sn as boolean); document.documentElement.style.fontSize = `${(s as number) * (sn ? 1.125 : 1)}%`; }, [size, sun] as const);
      const rows = await page.getByTestId('timeline').evaluate((box) => {
        const probe = box.appendChild(document.createElement('small'));
        const plain = parseFloat(getComputedStyle(probe).fontSize);
        probe.remove();
        return [...box.querySelectorAll('[data-kind="spray"]')].map((card) => {
          const date = card.querySelector('small')!;
          const range = document.createRange();
          range.selectNodeContents(date);
          const outside = [...range.getClientRects()].filter((r) => r.right > card.getBoundingClientRect().right + 0.5).length;
          return [parseFloat(getComputedStyle(card).fontSize), parseFloat(getComputedStyle(date).fontSize), plain, outside] as [number, number, number, number];
        });
      });
      check(rows, `field ${i}, ${size} %, ${width} px`);
    }
    await page.evaluate(() => { document.documentElement.style.fontSize = ''; document.documentElement.removeAttribute('data-sun'); });
    await page.getByTestId('detail-back').click();
  }
  return seen;
}

for (const lang of ['el', 'tr', 'en']) for (const sun of [false, true]) {
  test(`${lang}${sun ? ', Daylight mode' : ''}: at large text the date of a spraying card is never larger than its line`, async ({ page }) => {
    test.slow();
    const seen = await walk(page, lang, sun, [150, 175, 200], (rows, what) => {
      for (const [line, date, plain, outside] of rows) {
        expect.soft(date, what).toBeLessThanOrEqual(line);
        expect.soft(date, `${what}: a date that was not larger than its line keeps its size`).toBeCloseTo(Math.min(plain, line), 2);
        expect.soft(outside, `${what}: the date stays inside the card`).toBe(0);
      }
    });
    expect(seen, 'the Demo has sprayed fields, or this test checks nothing').toBeGreaterThan(0);
  });
}

test('at 100 and 112.5 % the date of a spraying card keeps the size of every small line', async ({ page }) => {
  test.slow();
  let checked = 0;
  for (const sun of [false, true]) {
    checked += await walk(page, 'el', sun, [100, 112.5], (rows, what) => { for (const [, date, plain] of rows) expect.soft(date, what).toBeCloseTo(plain, 2); });
  }
  expect(checked).toBeGreaterThan(0);
});
