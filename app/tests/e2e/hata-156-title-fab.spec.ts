import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { coveredBy, plusState } from './helpers/bar-plus';

// hata-156 (#1213 guard NITs; guard RED on #1222 round 1): in Daylight mode («Φως ημέρας», text 112.5 %) at 320 px, season Demo, page scrolled (the sticky bar then shows the title, the «ΕΠΙΔΕΙΞΗ» chip and the buttons):
//   (a) the title is never broken inside its word; (b) the page never scrolls sideways and nothing in the bar leaves the screen (the first fix pushed the buttons off: +3 px on Σήμερα, +46 px on Χωράφια);
//   (c) the chip stays visible (it is what tells the Demo from the real data); (d) (rk-1 b) the «+», now in the bar, is on screen, reachable and touches neither the title nor the chip, and nothing sits on the «Χωρίς φύτευση» text.
// Every scroll position (step 40 px) of Σήμερα and Χωράφια is measured.
test.use({ viewport: { width: 320, height: 700 } });

async function daylight(page: Page, tab: 'today' | 'parcels'): Promise<void> {
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await openSettings(page);
  await page.getByTestId('sun-on').click();
  await expect(page.locator('html')).toHaveAttribute('data-sun', '');
  await goTab(page, tab);
  await page.waitForTimeout(1500);
}

const bar = (page: Page) => page.evaluate(() => {
  const h = document.querySelector('main h1.ds-appbar-title')!;
  const r = document.createRange(); r.selectNodeContents(h);
  const cw = document.documentElement.clientWidth;
  const b = document.querySelector('.ds-appbar')!;
  const kids = [...b.children].map((c) => c.getBoundingClientRect()).filter((q) => q.width > 0);
  const chip = document.querySelector('.ds-appbar-chip') as HTMLElement | null; const cr = chip?.getBoundingClientRect();
  return {
    lines: new Set([...r.getClientRects()].map((q) => Math.round(q.top))).size, titleOver: h.scrollWidth - h.clientWidth,
    docOver: document.documentElement.scrollWidth - cw, barOver: b.scrollWidth - b.clientWidth, offScreen: Math.max(0, ...kids.map((q) => Math.round(q.right) - cw)),
    chipShown: cr !== undefined && cr.width > 0 && cr.height > 0, chipText: (chip?.textContent ?? '').trim(),
  };
});

async function sweep(page: Page, withFab: boolean): Promise<number> {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  let chipSeen = 0;
  for (let y = 0; y <= height; y += 40) {
    await page.evaluate((to) => window.scrollTo(0, to), y);
    await page.evaluate(() => new Promise<void>((d) => requestAnimationFrame(() => requestAnimationFrame(() => d()))));
    await page.waitForTimeout(350);   // the title's font-size transition
    const m = await bar(page);
    expect(m.docOver, `the page scrolls sideways by ${m.docOver} px (scrolled to ${y})`).toBeLessThanOrEqual(0);
    expect(m.barOver, `the bar overflows by ${m.barOver} px (scrolled to ${y})`).toBeLessThanOrEqual(0);
    expect(m.offScreen, `a bar item sits ${m.offScreen} px outside the screen (scrolled to ${y})`).toBeLessThanOrEqual(0);
    expect(m.lines, `the title is split over lines (scrolled to ${y})`).toBe(1);
    expect(m.titleOver, `the title is wider than its box (scrolled to ${y})`).toBeLessThanOrEqual(0);
    if (m.chipShown) { chipSeen += 1; expect(m.chipText, 'the Demo chip keeps its word').not.toBe(''); }
    if (withFab) {
      const pl = await plusState(page);   // rk-1 b: the plus is the third button of the bar: it must fit on a 320 px Daylight screen without touching the title or the chip
      expect(pl.inBar && pl.onScreen && pl.hit && pl.visible, `the plus is in the bar, on screen and reachable (scrolled to ${y}): ${JSON.stringify(pl)}`).toBe(true);
      const clash = await page.evaluate(() => {
        const f = document.querySelector('[data-testid=quick-open]')!.getBoundingClientRect(); const out: string[] = [];
        const title = document.querySelector('main h1.ds-appbar-title')!; const chip = document.querySelector('.ds-appbar-chip');
        const rg = document.createRange(); rg.selectNodeContents(title);
        for (const q of [...rg.getClientRects(), ...(chip ? [chip.getBoundingClientRect()] : [])]) if (q.width > 0 && q.height > 0 && q.left < f.right && f.left < q.right && q.top < f.bottom && f.top < q.bottom) out.push('title or chip');
        return out;
      });
      expect(clash, `the plus sits on the title or the chip (scrolled to ${y})`).toEqual([]);
      expect(await coveredBy(page, '[data-testid=cut-empty]', true), `something sits on the «Χωρίς φύτευση» text (scrolled to ${y})`).toEqual([]);
    }
  }
  return chipSeen;
}

test('Daylight mode at 320 px, Σήμερα: title whole, no sideways scroll, chip kept, the «+» in the bar clear of title and chip, nothing on the «Χωρίς φύτευση» text', async ({ page }) => {
  await daylight(page, 'today');
  await expect(page.getByTestId('cut-empty')).toBeAttached();   // the Demo has fields without a planting
  const top = await bar(page);
  expect(top.lines, 'the title is split over lines (page top)').toBe(1);
  expect(await sweep(page, true), 'the sweep reached the state with the chip shown').toBeGreaterThan(3);
});

test('Daylight mode at 320 px, Χωράφια: scrolled with the Demo chip shown, no sideways scroll and nothing pushed off the screen', async ({ page }) => {
  await daylight(page, 'parcels');
  expect(await sweep(page, false), 'the sweep reached the state with the chip shown').toBeGreaterThan(1);
});
