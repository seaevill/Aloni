import { expect, test } from '@playwright/test';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// bakim-1213: main went red on hata-157-fab-touch («the «+» overlaps button[urgent-action] «Δείτε γιατί»», 320 px, scroll 40, the first step of the walk; CI WebKit, twice on main, 2026-12-11 and 2026-12-12).
// Root cause (read from the failure): the «+» was placed for the page as it was one step earlier, yet data-fab-for said «40:<height>». The stamp was written from scrollY, but the boxes were measured with
// getBoundingClientRect: when the engine reports the new scrollY before the boxes have moved (the WebKit lag the QuickAdd comment describes), the placement is stale and carries the new scroll's stamp, and nothing re-places it.
// The claim: a placement is written (and stamped) only from boxes measured at the scroll offset scrollY reports; while the two disagree the «+» is measured again on the next frame.
// This test makes the engine lag on purpose (every element box reports the page as it was 40 px earlier, for the first frames after the scroll), then lets it catch up WITHOUT a second scroll event.
const LINK = 'a[href], .btn.quiet';

test('the «+» is measured again when the boxes lag behind scrollY (320 px, unsigned labels)', async ({ page }) => {
  await fixClock(page);
  await page.setViewportSize({ width: 320, height: 667 });
  await page.goto('/');
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await page.evaluate(() => new Promise<void>((ok, bad) => {   // every label unsigned: the urgent line says «Άγνωστη αναμονή» (as in hata-157-fab-touch)
    const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
    o.onsuccess = () => { const tx = o.result.transaction(['label_uses'], 'readwrite'); const st = tx.objectStore('label_uses'); const g = st.getAll(); g.onsuccess = () => { for (const r of g.result as Array<Record<string, unknown>>) st.put({ ...r, sign_off: null }); }; tx.oncomplete = () => ok(); };
  }));
  await page.reload();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('harvest-open')).toBeAttached();
  await expect(page.getByTestId('urgent-action')).toBeAttached();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - innerHeight), 'the page is long enough to scroll').toBeGreaterThan(400);
  await expect.poll(() => page.evaluate(() => document.querySelector('[data-testid=quick-open]')?.getAttribute('data-fab-for') === scrollY + ':' + document.documentElement.scrollHeight), 'placed at the top').toBe(true);

  await expect.poll(() => page.evaluate(() => new Promise<boolean>((res) => { const h0 = document.documentElement.scrollHeight; const top0 = document.querySelector('[data-testid=urgent-action]')!.getBoundingClientRect().top; let n = 0; const tick = (): void => { if (document.documentElement.scrollHeight !== h0 || document.querySelector('[data-testid=urgent-action]')!.getBoundingClientRect().top !== top0) return res(false); if (++n < 30) requestAnimationFrame(tick); else res(true); }; tick(); })), 'the layout holds still for 30 frames').toBe(true);
  // the lagging engine (the fixed «+» and tab bar do not scroll, so they are not shifted): boxes keep reporting the page 40 px higher than scrollY says, until `lag` is set back to 0
  await page.evaluate(() => {
    const w = window as unknown as { __lag: number };
    w.__lag = 0;
    const orig = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function (this: Element): DOMRect { const r = orig.call(this); return w.__lag === 0 || this.matches('[data-testid=quick-open], nav.tabs') ? r : new DOMRect(r.x, r.y + w.__lag, r.width, r.height); };
  });
  await page.evaluate(() => new Promise<void>((done) => { (window as unknown as { __lag: number }).__lag = 40; window.scrollTo(0, 40); requestAnimationFrame(() => requestAnimationFrame(() => done())); }));
  expect(await page.evaluate(() => scrollY), 'the walk is at 40').toBeGreaterThanOrEqual(40);
  await page.evaluate(() => new Promise<void>((done) => { (window as unknown as { __lag: number }).__lag = 0; requestAnimationFrame(() => done()); }));   // the engine catches up; no new scroll event

  await expect.poll(() => page.evaluate(() => document.querySelector('[data-testid=quick-open]')?.getAttribute('data-fab-for') === scrollY + ':' + document.documentElement.scrollHeight), 'placed for scroll 40').toBe(true);
  const hits = await page.evaluate((sel) => {
    const fab = document.querySelector('[data-testid=quick-open]')!; const f = fab.getBoundingClientRect();
    const tab = document.querySelector('nav.tabs')!.getBoundingClientRect().top; const out: string[] = [];
    for (const e of document.querySelectorAll(sel)) {
      if (e === fab || fab.contains(e) || e.contains(fab)) continue;
      const r = e.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.top >= tab) continue;
      if (r.left < f.right && f.left < r.right && r.top < f.bottom && f.top < r.bottom) out.push(`${e.tagName.toLowerCase()}[${e.getAttribute('data-testid') ?? e.className}]`);
    }
    return out;
  }, LINK);
  expect(hits, 'the «+» overlaps no link once the boxes caught up').toEqual([]);
});
