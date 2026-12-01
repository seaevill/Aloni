import { expect, test } from '@playwright/test';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';

// hata-2: the floating «＋» on Σήμερα must never sit on top of the page's own buttons (spray, harvest, plan a job) while it can be tapped.
// Walk the whole page from top to bottom: at every scroll step the «＋» is either out of the way hops clear of them; its rectangle never meets any of those buttons.
const OWN = ['spray-open', 'harvest-open', 'job-open'];
for (const width of [320, 375, 390]) {
  test(`the plus never covers the spray / harvest / job buttons while visible (${width} px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 667 });
    await page.goto('/');
    await openSettings(page);
    await page.locator('main button.btn').first().click();
    await expect(page.getByTestId('demo-banner')).toBeVisible();
    await page.locator('nav.tabs [data-tab="today"]').click();
    await expect(page.getByTestId('harvest-open')).toBeAttached();
    const state = () => page.evaluate((ids) => {
      const box = (e: Element) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
      const fab = document.querySelector('[data-testid=quick-open]')!;
      const cs = getComputedStyle(fab);
      const live = cs.visibility !== 'hidden' && cs.display !== 'none' && cs.pointerEvents !== 'none' && Number(cs.opacity) > 0;
      const f = box(fab);
      const hit = ids.filter((id) => { const e = document.querySelector(`[data-testid=${id}]`); if (!e) return false; const r = box(e); return r.l < f.r && f.l < r.r && r.t < f.b && f.t < r.b; });
      const tab = document.querySelector('nav.tabs')!.getBoundingClientRect();
      const placed = f.t >= 0 && f.b <= tab.top && f.r <= innerWidth;   // on screen and never under the tab bar
      return { live, placed, hit, at: Math.round(scrollY), max: document.documentElement.scrollHeight - innerHeight };
    }, OWN);
    const first = await state();
    expect(first.live, 'the plus is there when the page opens').toBe(true);
    let sawLive = 0;
    for (let y = 0; ; y += 24) {
      await page.evaluate((v) => new Promise<void>((done) => { window.scrollTo(0, v); requestAnimationFrame(() => requestAnimationFrame(() => done())); }), y);   // two frames: the page reacts to the scroll
      const s = await state();
      expect(s.live && s.hit.length > 0 ? s.hit : [], `scroll ${s.at}: the visible plus covers`).toEqual([]);
      expect(s.placed, `scroll ${s.at}: the plus is on screen above the tab bar`).toBe(true);
      if (s.live) sawLive++;
      if (y >= s.max) { expect(s.live, 'the plus is back at the page end').toBe(true); break; }
    }
    expect(sawLive, 'the plus stays reachable on most of the page').toBeGreaterThan(20);
  });
}

// hata-4: the same walk for the TEXT of the page's own «Αρχείο ψεκασμών …» line (ar-2b) and the «Για κοπή σήμερα · N φυτεύσεις» header (dv-8): the visible plus never meets a text box of either (season Demo, fixed clock).
const TEXT = ['today-register', 'cut-head'];
for (const width of [320, 375, 390]) {
  test(`the plus never covers the register line or the «Για κοπή σήμερα» header text while visible (${width} px)`, async ({ page }) => {
    await fixClock(page);
    await page.setViewportSize({ width, height: 667 });
    await page.goto('/');
    await openSettings(page);
    await page.getByTestId('demo-season-load').click();
    await expect(page.getByTestId('demo-banner')).toBeVisible();
    await page.locator('nav.tabs [data-tab="today"]').click();
    for (const id of TEXT) await expect(page.getByTestId(id), `${id} is on the page`).toBeAttached();
    const state = () => page.evaluate((ids) => {
      const fab = document.querySelector('[data-testid=quick-open]')!;
      const cs = getComputedStyle(fab);
      const live = cs.visibility !== 'hidden' && cs.display !== 'none' && cs.pointerEvents !== 'none' && Number(cs.opacity) > 0;
      const f = fab.getBoundingClientRect();
      const hit: string[] = [];
      for (const id of ids) {
        const e = document.querySelector(`[data-testid=${id}]`);
        if (!e) continue;
        const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
        for (let n = w.nextNode(); n; n = w.nextNode()) {
          if (!n.textContent || n.textContent.trim() === '') continue;
          const rg = document.createRange();
          rg.selectNodeContents(n);
          for (const r of Array.from(rg.getClientRects())) if (r.width > 0 && r.left < f.right && f.left < r.right && r.top < f.bottom && f.top < r.bottom) hit.push(`${id}: «${n.textContent.trim()}»`);
        }
      }
      const tab = document.querySelector('nav.tabs')!.getBoundingClientRect();
      const dbg = JSON.stringify({ fab: [f.left, f.top, f.right, f.bottom].map(Math.round), cls: fab.className, dy: (fab as HTMLElement).style.getPropertyValue('--fab-dy'), tabTop: Math.round(tab.top), ih: innerHeight, yields: Array.from(document.querySelectorAll('[data-fab-yield]')).map((e) => { const r = e.getBoundingClientRect(); return [e.getAttribute('data-testid'), Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; }), reg: (() => { const e = document.querySelector('[data-testid=today-register]'); if (!e) return null; const rg = document.createRange(); rg.selectNodeContents(e); return Array.from(rg.getClientRects()).map((r) => [r.left, r.top, r.right, r.bottom].map(Math.round)); })() });
      return { live, hit, dbg, placed: f.top >= 0 && f.bottom <= tab.top, at: Math.round(scrollY), max: document.documentElement.scrollHeight - innerHeight };
    }, TEXT);
    let sawLive = 0;
    for (let y = 0; ; y += 24) {
      await page.evaluate((v) => new Promise<void>((done) => { window.scrollTo(0, v); requestAnimationFrame(() => requestAnimationFrame(() => done())); }), y);
      const s = await state();
      expect(s.live && s.hit.length > 0 ? s.hit : [], `scroll ${s.at}: the visible plus covers text ${s.dbg}`).toEqual([]);
      expect(s.placed, `scroll ${s.at}: the plus is on screen above the tab bar`).toBe(true);
      if (s.live) sawLive++;
      if (y >= s.max) break;
    }
    expect(sawLive, 'the plus stays reachable on most of the page').toBeGreaterThan(20);
  });
}
