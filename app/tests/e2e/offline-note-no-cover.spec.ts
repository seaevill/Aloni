import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { goTab } from './helpers/tabs';
import { settleLayout } from './helpers/settle';

// hata-24b (night 2026-11-30): after hata-24 the «ready offline» note («Έτοιμο και χωρίς σήμα») floated over page content above the tab bar
// (it hid «Αρχείο ψεκασμών … συμπλήρωση», «Αναφορές και φωτογραφίες»). It must never share a pixel with visible content or the Demo strip.
// The tab bar is chrome, not content: the note sits over it for its few seconds.
const CONTENT = 'main :is(h1,h2,h3,p,small,label,a,button,input,select,textarea,li,summary,img), .demo-ribbon, [data-testid="demo-banner"], .quick-fab, .toast, .btn';

async function overlaps(page: Page): Promise<string[]> {
  return page.evaluate((selector) => {
    const note = document.querySelector('[data-testid="offline-ready"]');
    if (!note) return ['no note'];
    const n = note.getBoundingClientRect();
    const hits: string[] = [];
    for (const el of Array.from(document.querySelectorAll(selector))) {
      if (note.contains(el)) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.bottom <= 0 || r.top >= window.innerHeight) continue;       // not on screen
      const x = Math.min(n.right, r.right) - Math.max(n.left, r.left);
      const y = Math.min(n.bottom, r.bottom) - Math.max(n.top, r.top);
      if (x <= 0.5 || y <= 0.5) continue;
      const px = Math.max(n.left, r.left) + x / 2; const py = Math.max(n.top, r.top) + y / 2;
      if (document.elementFromPoint(px, py)?.closest('nav.tabs')) continue;     // already behind the tab bar: the note hides nothing that was visible
      hits.push(`${el.tagName.toLowerCase()}[${el.getAttribute('data-testid') ?? ''}] "${(el.textContent ?? '').trim().slice(0, 30)}"`);
    }
    return hits;
  }, CONTENT);
}

async function demo(page: Page, width: number): Promise<void> {
  await page.setViewportSize({ width, height: 667 });
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();     // load the Demo farm
  await expect(page.getByTestId('cut-today')).toBeVisible();   // q-3p: «today-counts» is drawn once the first five tables are read; the cut block follows later reads and until then Today is too short to scroll
  await settleLayout(page, 'today-counts');
}

for (const width of [320, 375]) {
  for (const place of ['today', 'more', 'harvest'] as const) {
    test(`the «ready offline» note covers no content and not the Demo strip: ${place} (${width} px)`, async ({ page }) => {
      await demo(page, width);
      if (place === 'more') { await goTab(page, 'more'); await expect(page.getByTestId('more-menu')).toBeVisible(); }
      if (place === 'harvest') { await page.getByTestId('harvest-open').click(); await expect(page.getByTestId('harvest-chip').first()).toBeVisible(); }   // q-3p: the planting chips follow the form's own reads
      await page.evaluate(() => window.__aloniTest?.offlineReady());
      if (place === 'harvest') await expect(page.getByTestId('offline-ready')).toBeHidden();   // dt-5 (71): a form has no tab bar to sit over, so the note waits until the form is closed instead of covering it
      else await expect(page.getByTestId('offline-ready')).toBeVisible();
      expect(await overlaps(page)).toEqual([]);
      await expect(page.getByTestId('demo-banner')).toBeVisible();
      await page.evaluate(() => window.scrollTo(0, 300));                   // scrolled to the middle: still nothing under the note
      expect(await page.evaluate(() => Math.round(window.scrollY)), 'the page really is scrolled').toBe(300);   // q-3p: a page still short clamps the scroll, and the check below would look at the top again
      expect(await overlaps(page)).toEqual([]);
    });
  }
}

test('a touch anywhere dismisses the «ready offline» note at once and still reaches what was tapped', async ({ page }) => {
  await demo(page, 375);
  await page.evaluate(() => window.__aloniTest?.offlineReady());
  await expect(page.getByTestId('offline-ready')).toBeVisible();
  // q-2k: the page's real service worker can announce «ready offline» again a few ms after the tap and put the note back, so «gone» is read from the removal recorded as it happens, not from the page afterwards
  await page.evaluate(() => {
    const w = window as unknown as { __noteRemoved: boolean };
    w.__noteRemoved = false;
    new MutationObserver((ms) => { for (const m of ms) for (const n of Array.from(m.removedNodes)) if (n instanceof Element && n.matches('[data-testid="offline-ready"]')) w.__noteRemoved = true; }).observe(document.body, { childList: true, subtree: true });
  });
  await goTab(page, 'more');
  await expect.poll(() => page.evaluate(() => (window as unknown as { __noteRemoved: boolean }).__noteRemoved), { timeout: 1500 }).toBe(true);
  await expect(page.getByTestId('open-settings')).toBeVisible();
});
