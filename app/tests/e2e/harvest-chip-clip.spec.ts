import { expect, test, type Page } from '@playwright/test';
import { goTab } from './helpers/tabs';

// hata-27 (meeting 2026-11-30, M25): a locked chip («🔒 Ρόκα άγνωστο») was clipped in the harvest form at 320/375 px. Every chip must show its whole text: the text is never wider
// or taller than the chip, and the chip keeps its tap height (72 px in the worker view, the normal tap size in the owner form).
const TAP_OWNER = 44;
const TAP_WORKER = 72;

async function measure(page: Page) {
  return page.getByTestId('harvest-chip').evaluateAll((els) => els.map((e) => {
    const b = e as HTMLElement; const s = b.querySelector('span') as HTMLElement; const locked = b.querySelector('svg[data-icon="lock"]') !== null;
    const r = b.getBoundingClientRect(); const sr = s.getBoundingClientRect();
    // a word that is split across two lines (hyphenation «Μαϊντα-νός», or a break inside a word) reads as clipped: count the lines each word of the chip text sits on
    const split: string[] = [];
    const walker = document.createTreeWalker(s, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const txt = n.textContent ?? '';
      for (const m of txt.matchAll(/\S+/g)) {
        const range = document.createRange(); range.setStart(n, m.index ?? 0); range.setEnd(n, (m.index ?? 0) + m[0].length);
        const lines = new Set([...range.getClientRects()].map((q) => Math.round(q.top)));
        if (lines.size > 1) split.push(m[0]);
      }
    }
    return { locked, split, text: b.innerText.replace(/\s+/g, ' '), cw: b.clientWidth, sw: b.scrollWidth, ch: b.clientHeight, sh: b.scrollHeight, h: Math.round(r.height), textRight: Math.round(sr.right), textBottom: Math.round(sr.bottom), chipRight: Math.round(r.right), chipBottom: Math.round(r.bottom), overflowX: getComputedStyle(b).overflowX };
  }));
}

for (const width of [320, 375]) {
  for (const view of ['owner', 'worker'] as const) {
    test(`harvest chips (locked ones too) are not clipped: ${view} view, ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      await page.goto('/');
      await page.getByTestId('empty-state').locator('button').nth(1).click();
      await expect(page.getByTestId('today-counts')).toBeVisible();
      if (view === 'worker') { await goTab(page, 'more'); await page.getByTestId('open-worker-view').click(); await page.getByTestId('worker-tab-harvest').click(); } else { await page.getByTestId('harvest-open').click(); }
      await expect(page.getByTestId('harvest-chip').first()).toBeVisible();
      const all = await measure(page);
      expect(all.filter((c) => c.locked).length, 'the Demo farm has locked chips (the drawn lock, dt-6: no colour emoji)').toBeGreaterThan(0);
      for (const c of all) {
        expect(c.split, `${c.text}: a word is split over two lines`).toEqual([]);
        expect(c.sw, `${c.text}: wider than its chip`).toBeLessThanOrEqual(c.cw);
        expect(c.sh, `${c.text}: taller than its chip`).toBeLessThanOrEqual(c.ch);
        expect(c.textRight, `${c.text}: text sticks out right`).toBeLessThanOrEqual(c.chipRight);
        expect(c.textBottom, `${c.text}: text sticks out below`).toBeLessThanOrEqual(c.chipBottom);
        expect(c.h, `${c.text}: tap height`).toBeGreaterThanOrEqual(view === 'worker' ? TAP_WORKER : TAP_OWNER);
      }
    });
  }
}
