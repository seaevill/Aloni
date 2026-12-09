import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// hata-157: on Σήμερα at 375 px (Demo, page at the top) the «+» sat on the «Δείτε γιατί» link of the urgent line and covered it: a tap meant for the link could open the «+» menu.
// The «+» hops away from the page's own spray / harvest / job buttons (data-fab-yield) but knew nothing of the other things a finger can press.
// The claim: wherever the «+» rests, it overlaps no LINK of the page (an a[href], or a link-style button .btn.quiet). The wider rule («no touchable element at all») is deliberately not the claim: the cut rows, planting cards and count rows are full-width
// cards that a finger can also press beside the «+» (measured on main: 94 steps with «Κοπή», 55 with a cut card ...), and fab-away / fab-keep-guard define the «+» as the one thing that may sit over a card. A link is small and its whole box is its label. Season Demo, fixed clock, every scroll step (40 px) of the page, at 320, 375 and 390 px,
// in the normal and the Daylight («Φως ημέρας») mode, with the labels as shipped and with every label unsigned (the «Άγνωστη αναμονή» urgent line).
const LINK = 'a[href], .btn.quiet';
type Fixture = 'shipped' | 'unsigned';

async function load(page: Page, width: number, sun: boolean, fixture: Fixture): Promise<void> {
  await fixClock(page);
  await page.setViewportSize({ width, height: 667 });
  await page.goto('/');
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  if (fixture === 'unsigned') {
    await page.evaluate(() => new Promise<void>((ok, bad) => {   // every label unsigned: the urgent line says «Άγνωστη αναμονή», as the shots show
      const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
      o.onsuccess = () => { const tx = o.result.transaction(['label_uses'], 'readwrite'); const st = tx.objectStore('label_uses'); const g = st.getAll(); g.onsuccess = () => { for (const r of g.result as Array<Record<string, unknown>>) st.put({ ...r, sign_off: null }); }; tx.oncomplete = () => ok(); };
    }));
    await page.reload();
  }
  if (sun) { await openSettings(page); await page.getByTestId('sun-on').click(); await expect(page.locator('html')).toHaveAttribute('data-sun', ''); }
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('harvest-open')).toBeAttached();
  if (fixture === 'unsigned') await expect(page.getByTestId('urgent-action')).toBeAttached();
}

/** The links the «+» overlaps right now (empty when it overlaps none). Only what a finger can reach: drawn, on screen above the tab bar. */
const hits = (page: Page) => page.evaluate((sel) => {
  const fab = document.querySelector('[data-testid=quick-open]')!; const f = fab.getBoundingClientRect();
  const tab = document.querySelector('nav.tabs')!.getBoundingClientRect().top;
  const out: string[] = [];
  for (const e of document.querySelectorAll(sel)) {
    if (e === fab || fab.contains(e) || e.contains(fab)) continue;
    const r = e.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.top >= tab) continue;
    if (!(e as HTMLElement).checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    if (r.left < f.right && f.left < r.right && r.top < f.bottom && f.top < r.bottom) out.push(`${e.tagName.toLowerCase()}[${e.getAttribute('data-testid') ?? e.className}] «${(e.textContent ?? '').trim().slice(0, 30)}»`);
  }
  return out;
}, LINK);

for (const width of [320, 375, 390]) for (const sun of [false, true]) for (const fixture of ['shipped', 'unsigned'] as const) {
  test(`the «+» at rest overlaps no link of Σήμερα (${width} px${sun ? ', Daylight' : ''}, ${fixture} labels)`, async ({ page }) => {
    await load(page, width, sun, fixture);
    const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    let steps = 0;
    for (let y = 0; ; y += 40) {
      const to = Math.min(y, max);
      await page.evaluate((v) => new Promise<void>((done) => { window.scrollTo(0, v); requestAnimationFrame(() => requestAnimationFrame(() => done())); }), to);
      await expect.poll(() => page.evaluate(() => document.querySelector('[data-testid=quick-open]')?.getAttribute('data-fab-for') === scrollY + ':' + document.documentElement.scrollHeight), `scroll ${to}: placed`).toBe(true);
      expect(await hits(page), `scroll ${to}: the «+» overlaps`).toEqual([]);
      steps++;
      if (y >= max) break;
    }
    expect(steps, 'the whole page was walked').toBeGreaterThan(5);
  });
}

// hata-157 round 2 (guard MUST 2): hopping off a link must not land the «+» on the safety text. The «+» never covers a DRAWN LINE OF TEXT of the REI lines (rei-line) or the urgent line (urgent): the lines are read with Range.getClientRects, not the box (a box has empty ends).
// The same walk and the same 12 configurations. fab-keep-guard only reads the keep boxes in the no-free-spot fallback (data-fab-over); this one reads the real hop.
const SAFETY_TEXT = '[data-testid=rei-line], [data-testid=urgent]';
const covered = (page: Page) => page.evaluate((sel) => {
  const f = document.querySelector('[data-testid=quick-open]')!.getBoundingClientRect(); const out: string[] = [];
  for (const box of document.querySelectorAll(sel)) {
    const w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (!n.textContent?.trim()) continue; const r = document.createRange(); r.selectNodeContents(n);
      for (const q of r.getClientRects()) if (q.width > 0 && q.height > 0 && q.left < f.right && f.left < q.right && q.top < f.bottom && f.top < q.bottom) out.push(`${box.getAttribute('data-testid')} «${(n.textContent ?? '').trim().slice(0, 30)}»`);
    }
  }
  return out;
}, SAFETY_TEXT);

for (const width of [320, 375, 390]) for (const sun of [false, true]) for (const fixture of ['shipped', 'unsigned'] as const) {
  test(`the «+» never covers a line of REI or urgent text (${width} px${sun ? ', Daylight' : ''}, ${fixture} labels)`, async ({ page }) => {
    await load(page, width, sun, fixture);
    const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    let seen = 0;
    for (let y = 0; ; y += 40) {
      const to = Math.min(y, max);
      await page.evaluate((v) => new Promise<void>((done) => { window.scrollTo(0, v); requestAnimationFrame(() => requestAnimationFrame(() => done())); }), to);
      await expect.poll(() => page.evaluate(() => document.querySelector('[data-testid=quick-open]')?.getAttribute('data-fab-for') === scrollY + ':' + document.documentElement.scrollHeight), `scroll ${to}: placed`).toBe(true);
      expect(await covered(page), `scroll ${to}: the «+» covers`).toEqual([]);
      seen += await page.evaluate((s) => document.querySelectorAll(s).length, SAFETY_TEXT);
      if (y >= max) break;
    }
    expect(seen, 'the walk met the REI / urgent lines').toBeGreaterThan(0);
  });
}
