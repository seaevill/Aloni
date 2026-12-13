import { expect, test } from '@playwright/test';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { coveredBy } from './helpers/bar-plus';

// Escape attempts for `coveredBy` (hata-157 / hata-158 were opened for a floating box that covered only the END of a line or the EDGE of a link, never its centre).
// A fixed box that covers only 30 % of a link, 30 % of the last line of the REI text, or the end of a chip must be reported; a box that covers nothing of them must not.
test.use({ viewport: { width: 375, height: 812 } });
type Box = { l: number; t: number; w: number; h: number };
async function setup(page: import('@playwright/test').Page): Promise<void> {
  await fixClock(page);
  await page.goto('/');
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('urgent-action')).toBeVisible();
}
const cover = (page: import('@playwright/test').Page, box: Box) => page.evaluate((b) => { const d = document.createElement('div'); d.id = 'esc-cover'; d.style.cssText = `position:fixed;z-index:30;left:${b.l}px;top:${b.t}px;width:${b.w}px;height:${b.h}px;background:#f0f`; document.body.append(d); }, box);
const rectOf = (page: import('@playwright/test').Page, sel: string, text: boolean) => page.evaluate(([s, byText]) => {
  const e = document.querySelector(s as string)!; let r = e.getBoundingClientRect();
  if (byText) { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let last: Range | null = null; for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent?.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n); last = rg; } const q = [...last!.getClientRects()].pop()!; r = q; }
  return { l: r.left, t: r.top, w: r.width, h: r.height };
}, [sel, text] as const);

test('a box over only the last 30 % of a link is reported (the centre stays free)', async ({ page }) => {
  await setup(page);
  expect(await coveredBy(page, '[data-testid=urgent-action]')).toEqual([]);
  const r = await rectOf(page, '[data-testid=urgent-action]', false);
  await cover(page, { l: r.l + r.w * 0.7, t: r.t - 4, w: r.w * 0.3 + 8, h: r.h + 8 });
  expect((await coveredBy(page, '[data-testid=urgent-action]')).length).toBeGreaterThan(0);
});

test('a box over only the last 30 % of a REI text line is reported (the centre of the line stays free)', async ({ page }) => {
  await setup(page);
  expect(await coveredBy(page, '[data-testid=rei-line]', true)).toEqual([]);
  const r = await rectOf(page, '[data-testid=rei-line]', true);
  await cover(page, { l: r.l + r.w * 0.7, t: r.t - 2, w: r.w * 0.3 + 4, h: r.h + 4 });
  expect((await coveredBy(page, '[data-testid=rei-line]', true)).length).toBeGreaterThan(0);
});

test('a box over only the right edge of a chip is reported', async ({ page }) => {
  await setup(page);
  expect(await coveredBy(page, '.badge')).toEqual([]);
  const r = await rectOf(page, 'section.today .badge', false);
  await cover(page, { l: r.l + r.w - 12, t: r.t - 4, w: 30, h: r.h + 8 });
  expect((await coveredBy(page, '.badge')).length).toBeGreaterThan(0);
});

// Gaps between sample points were the hole of the first fix: a box 10 px wide in the MIDDLE of a long line, or 10 px tall in the middle of a tall element, sits between the old sample points. The helper now intersects exact rectangles.
test('a 10 px wide box in the middle of a long REI line is reported (it sits between any sample points)', async ({ page }) => {
  await setup(page);
  const r = await rectOf(page, '[data-testid=rei-line]', true);
  await cover(page, { l: r.l + r.w * 0.32, t: r.t - 2, w: 10, h: r.h + 4 });
  expect((await coveredBy(page, '[data-testid=rei-line]', true)).length).toBeGreaterThan(0);
});

test('a 10 px tall band across the upper part of a tall element is reported', async ({ page }) => {
  await setup(page);
  const r = await rectOf(page, '[data-testid=loads-line]', false);
  await cover(page, { l: r.l - 2, t: r.t + r.h * 0.2, w: r.w + 4, h: 10 });
  expect((await coveredBy(page, '[data-testid=loads-line]')).length).toBeGreaterThan(0);
});

test('a layer that covers nothing of the element is not reported (the check is exact, not nervous)', async ({ page }) => {
  await setup(page);
  const r = await rectOf(page, '[data-testid=rei-line]', true);
  await cover(page, { l: r.l + r.w * 0.32, t: r.t + r.h + 6, w: 10, h: 10 });   // just under the line
  expect(await coveredBy(page, '[data-testid=rei-line]', true)).toEqual([]);
});
