import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings, goTab } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// hata-59 (evidence B3): in the season Demo the chip «Μαϊντανός Προγραμματισμένη» (a planned planting, shown under «Όλες οι άλλες φυτείες») was 164 px wide while its text needed 192 px:
// the text ran out of the chip at 320, 375 and 390 px, in the owner form and in the worker's «Συγκομιδή». The chip must hold its whole text, and no word may break in the middle.
for (const width of [320, 375, 390]) {
  for (const view of ['owner', 'worker'] as const) {
    test(`season Demo: the planned harvest chip holds its whole text, no word broken: ${view} view, ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await fixClock(page);
      await iphone(page);
      await openSettings(page);
      await loadDemoAndSettle(page, 'demo-season-load');
      await expect(page.getByTestId('demo-banner')).toBeVisible();
      await goTab(page, 'today');
      await expect(page.getByTestId('today-counts')).toBeVisible();
      if (view === 'worker') { await goTab(page, 'more'); await page.getByTestId('open-worker-view').click(); await page.getByTestId('worker-tab-harvest').click(); } else { await page.getByTestId('harvest-open').click(); }
      const chips = page.getByTestId('harvest-chip').filter({ hasText: 'Προγραμματισμένη' });
      await expect(chips.first()).toBeVisible();
      const all = await chips.evaluateAll((els) => els.map((e) => {
        const b = e as HTMLElement; const s = b.querySelector('span') as HTMLElement; const r = b.getBoundingClientRect(); const sr = s.getBoundingClientRect();
        const split: string[] = []; const walker = document.createTreeWalker(s, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode()) for (const m of (n.textContent ?? '').matchAll(/\S+/g)) {
          const range = document.createRange(); range.setStart(n, m.index ?? 0); range.setEnd(n, (m.index ?? 0) + m[0].length);
          if (new Set([...range.getClientRects()].map((q) => Math.round(q.top))).size > 1) split.push(m[0]);
        }
        return { text: b.innerText.replace(/\s+/g, ' '), split, cw: b.clientWidth, sw: b.scrollWidth, sRight: Math.round(sr.right), right: Math.round(r.right), sBottom: Math.round(sr.bottom), bottom: Math.round(r.bottom), spanSw: s.scrollWidth, spanCw: s.clientWidth };
      }));
      expect(all.length).toBeGreaterThan(0);
      for (const c of all) {
        expect(c.split, `${c.text}: a word is split over two lines`).toEqual([]);
        expect(c.sw, `${c.text}: chip content wider than the chip`).toBeLessThanOrEqual(c.cw);
        expect(c.spanSw, `${c.text}: text wider than its own box`).toBeLessThanOrEqual(c.spanCw);
        expect(c.sRight, `${c.text}: text sticks out right`).toBeLessThanOrEqual(c.right);
        expect(c.sBottom, `${c.text}: text sticks out below`).toBeLessThanOrEqual(c.bottom);
      }
    });
  }
}
