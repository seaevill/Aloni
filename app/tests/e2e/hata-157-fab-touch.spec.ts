import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { coveredBy } from './helpers/bar-plus';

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

/** The links of Σήμερα that something else sits on right now (empty when nothing does): drawn, on screen between the bar and the tab bar, and not the topmost thing at their centre. (rk-1 b1: shared helper, same walk, holds for anything that floats.) */
const hits = (page: Page) => coveredBy(page, LINK);

for (const width of [320, 375, 390]) for (const sun of [false, true]) for (const fixture of ['shipped', 'unsigned'] as const) {
  test(`the «+» at rest overlaps no link of Σήμερα (${width} px${sun ? ', Daylight' : ''}, ${fixture} labels)`, async ({ page }) => {
    await load(page, width, sun, fixture);
    const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    let steps = 0;
    for (let y = 0; ; y += 40) {
      const to = Math.min(y, max);
      await page.evaluate((v) => new Promise<void>((done) => { window.scrollTo(0, v); requestAnimationFrame(() => requestAnimationFrame(() => done())); }), to);
      await expect.poll(() => page.evaluate(() => document.querySelector('[data-testid=quick-open]')?.getAttribute('data-fab-for') === scrollY + ':' + document.documentElement.scrollHeight), `scroll ${to}: placed`).toBe(true);
      expect(await hits(page), `scroll ${to}: something sits on a link`).toEqual([]);
      steps++;
      if (y >= max) break;
    }
    expect(steps, 'the whole page was walked').toBeGreaterThan(5);
  });
}

// hata-157 round 2 (guard MUST 2): hopping off a link must not land the «+» on the safety text. The «+» never covers a DRAWN LINE OF TEXT of the REI lines (rei-line) or the urgent line (urgent): the lines are read with Range.getClientRects, not the box (a box has empty ends).
// The same walk and the same 12 configurations. fab-keep-guard only reads the keep boxes in the no-free-spot fallback (data-fab-over); this one reads the real hop.
const SAFETY_TEXT = '[data-testid=rei-line], [data-testid=urgent]';
const covered = (page: Page) => coveredBy(page, SAFETY_TEXT, true);

for (const width of [320, 375, 390]) for (const sun of [false, true]) for (const fixture of ['shipped', 'unsigned'] as const) {
  test(`the «+» never covers a line of REI or urgent text (${width} px${sun ? ', Daylight' : ''}, ${fixture} labels)`, async ({ page }) => {
    await load(page, width, sun, fixture);
    const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    let seen = 0;
    for (let y = 0; ; y += 40) {
      const to = Math.min(y, max);
      await page.evaluate((v) => new Promise<void>((done) => { window.scrollTo(0, v); requestAnimationFrame(() => requestAnimationFrame(() => done())); }), to);
      await expect.poll(() => page.evaluate(() => document.querySelector('[data-testid=quick-open]')?.getAttribute('data-fab-for') === scrollY + ':' + document.documentElement.scrollHeight), `scroll ${to}: placed`).toBe(true);
      expect(await covered(page), `scroll ${to}: something sits on a line of REI / urgent text`).toEqual([]);
      seen += await page.evaluate((s) => document.querySelectorAll(s).length, SAFETY_TEXT);
      if (y >= max) break;
    }
    expect(seen, 'the walk met the REI / urgent lines').toBeGreaterThan(0);
  });
}
