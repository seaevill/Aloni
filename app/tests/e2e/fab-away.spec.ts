import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// hata-38: the «＋» (quick add) steps out of the page's way. fab-overlap.spec.ts walks the page and proves the VISIBLE plus never covers a button; it never proves the two behaviours themselves:
//   (a) the plus HOPS above/below a page button that sits on it (a free spot exists) and stays usable there,
//   (b) with no free spot (hata-103) the plus does NOT hide: it stays visible and tappable above the content (data-fab-over) and goes back to its place once the page moves on,
//   (c) with nothing under it, it is visible, in its CSS place (bottom right, above the tab bar) and opens the menu.
// The overlaps are made on purpose (a marked box placed over the plus: data-fab-yield is the page's own marker), so each case is exact, not a matter of where the page happens to scroll.
const box = (page: Page) => page.evaluate(() => {
  const f = document.querySelector('[data-testid=quick-open]')!;
  const cs = getComputedStyle(f); const r = f.getBoundingClientRect();
  return { l: r.left, t: r.top, r: r.right, b: r.bottom, away: f.classList.contains('quick-fab-away'), over: f.hasAttribute('data-fab-over'), live: cs.visibility !== 'hidden' && cs.pointerEvents !== 'none' && cs.display !== 'none', tab: document.querySelector('nav.tabs')!.getBoundingClientRect().top };
});
type Box = Awaited<ReturnType<typeof box>>;
const meets = (a: Box, r: { l: number; t: number; r: number; b: number }) => r.l < a.r && a.l < r.r && r.t < a.b && a.t < r.b;

/** Put a marked box over the plus's CSS place (before any hop): just the plus's size ('on', a free spot exists above it), or the whole column above the tab bar ('wall', no free spot). The page's own marked buttons are unmarked first, so only this box decides (the real page is walked by fab-overlap.spec.ts). */
const place = (page: Page, how: 'on' | 'wall', keep = false) => page.evaluate(([m, k]) => {
  document.getElementById('h38-box')?.remove();
  document.querySelectorAll('[data-fab-yield]').forEach((e) => e.removeAttribute('data-fab-yield'));
  const f = document.querySelector('[data-testid=quick-open]') as HTMLElement;
  f.style.removeProperty('--fab-dy'); const r = f.getBoundingClientRect();
  const tab = document.querySelector('nav.tabs')!.getBoundingClientRect().top;
  const d = document.createElement('div'); d.id = 'h38-box'; d.setAttribute('data-fab-yield', '');
  const top = m === 'on' ? r.top - 4 : 0; const height = m === 'on' ? r.height + 8 : tab;
  d.style.cssText = `position:fixed;z-index:1;left:${r.left - 8}px;width:${r.width + 16}px;top:${top}px;height:${height}px;pointer-events:none`;
  document.body.append(d);
  document.getElementById('h103-keep')?.remove();
  if (k) {   // hata-103: a line of safety text (what a REI lock / «άγνωστο» badge is) right where the plus rests: the fallback spot must not cover it
    const s = document.createElement('div'); s.id = 'h103-keep'; s.setAttribute('data-fab-keep', ''); s.textContent = 'REI';
    s.style.cssText = `position:fixed;z-index:1;left:${r.left - 8}px;width:${r.width + 16}px;top:${r.top}px;height:${r.height}px;pointer-events:none`;
    document.body.append(s);
  }
  window.dispatchEvent(new Event('resize'));
  return new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())));   // the app re-places the plus in the next frame
}, [how, keep] as const);
const unplace = (page: Page) => page.evaluate(() => { document.getElementById('h38-box')?.remove(); document.getElementById('h103-keep')?.remove(); document.querySelectorAll('[data-fab-yield]').forEach((e) => e.removeAttribute('data-fab-yield')); window.dispatchEvent(new Event('resize')); return new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))); });

for (const width of [320, 375]) {
  test(`the plus hops off a button, hides only with no free spot, and comes back (${width} px)`, async ({ page }) => {
    await fixClock(page);
    await page.setViewportSize({ width, height: 667 });
    await page.goto('/');
    await openSettings(page);
    await loadDemoAndSettle(page, 'demo-season-load');
    await expect(page.getByTestId('demo-banner')).toBeVisible();
    await page.locator('nav.tabs [data-tab="today"]').click();
    await expect(page.getByTestId('harvest-open')).toBeAttached();
    await page.evaluate(() => window.scrollTo(0, 0));

    // (c) nothing under it (the page's own marked buttons are unmarked, so nothing at all is): in its CSS place, visible, bottom right above the tab bar, and it opens the menu
    await unplace(page);
    await expect.poll(async () => (await box(page)).live).toBe(true);
    const rest = await box(page);
    expect(rest.away).toBe(false);
    expect(rest.r, 'bottom right').toBeGreaterThan(width - 40);
    expect(rest.b, 'above the tab bar').toBeLessThanOrEqual(rest.tab);
    expect(rest.r - rest.l).toBeGreaterThanOrEqual(56);

    // (a) a button sits on it, a free spot exists: it hops clear of the button, stays on screen above the tab bar, stays usable
    await place(page, 'on');
    const wall = await page.evaluate(() => document.getElementById('h38-box')!.getBoundingClientRect().toJSON());
    await expect.poll(async () => (await box(page)).t, 'the plus moved off its place').not.toBe(rest.t);
    const hop = await box(page);
    expect(hop.away, 'a free spot exists: not hidden').toBe(false);
    expect(hop.live).toBe(true);
    expect(meets(hop, { l: wall.left, t: wall.top, r: wall.right, b: wall.bottom }), 'the hopped plus does not touch the button').toBe(false);
    expect(hop.t).toBeGreaterThanOrEqual(0); expect(hop.b).toBeLessThanOrEqual(hop.tab);
    await page.getByTestId('quick-open').click();
    await expect(page.getByTestId('quick-menu')).toBeVisible();
    await expect(page.getByTestId('quick-observe')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('quick-menu')).toHaveCount(0);

    // (b) the button covers the whole column: no free spot. hata-103: it no longer hides (that was the owner's only way to Παρατήρηση); it stays visible and tappable above the content, and comes back to its own place when the page moves on
    await place(page, 'wall');
    await expect.poll(async () => (await box(page)).over, 'no free spot: the plus stays, marked as sitting over the page').toBe(true);
    const over = await box(page);
    expect(over.away, 'never hidden').toBe(false);
    expect(over.live, 'visible and tappable').toBe(true);
    await expect(page.getByTestId('quick-open')).toBeVisible();
    await unplace(page);
    await expect.poll(async () => (await box(page)).over, 'the page moved on').toBe(false);
    const back = await box(page);
    expect(back.live).toBe(true);
    expect([back.l, back.t, back.r, back.b]).toEqual([rest.l, rest.t, rest.r, rest.b]);
    await page.getByTestId('quick-open').click();
    await expect(page.getByTestId('quick-observe')).toBeVisible();
  });
}

// hata-103: the full-column case. The plus must not vanish when no free spot exists: Παρατήρηση is reachable within ONE tap on the plus (open → «Παρατήρηση» → the form), at 320 and 375 px, and the fallback position never covers a line of safety text (marked data-fab-keep here; REI / PHI / «άγνωστο» lines on the real page carry the same mark).
for (const width of [320, 375]) {
  for (const keep of [false, true]) {
    test(`a full-column box leaves Παρατήρηση one tap away${keep ? ', clear of safety text' : ''} (${width} px)`, async ({ page }) => {
      await fixClock(page);
      await page.setViewportSize({ width, height: 667 });
      await page.goto('/');
      await openSettings(page);
      await page.getByTestId('demo-season-load').click();
      await expect(page.getByTestId('demo-banner')).toBeVisible();
      await page.locator('nav.tabs [data-tab="today"]').click();
      await expect(page.getByTestId('harvest-open')).toBeAttached();
      await page.evaluate(() => window.scrollTo(0, 0));
      await unplace(page);
      await place(page, 'wall', keep);
      await expect.poll(async () => (await box(page)).over, 'the app has placed the plus for the box').toBe(true);
      const b = await box(page);
      expect(b.away, 'not hidden').toBe(false);
      expect(b.live, 'visible and tappable').toBe(true);
      expect(b.t >= 0 && b.b <= b.tab && b.r <= width, 'on screen above the tab bar').toBe(true);
      expect(await page.evaluate(() => { const f = document.querySelector('[data-testid=quick-open]')!; const r = f.getBoundingClientRect(); return document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2)?.closest('[data-testid=quick-open]') === f; }), 'a finger at its centre hits the plus').toBe(true);
      if (keep) {
        const k = await page.evaluate(() => document.getElementById('h103-keep')!.getBoundingClientRect().toJSON());
        expect(meets(b, { l: k.left, t: k.top, r: k.right, b: k.bottom }), 'the plus does not cover the safety text').toBe(false);
      }
      await page.getByTestId('quick-open').click();   // one tap: the menu, then the entry itself
      await page.getByTestId('quick-observe').click();
      await expect(page.getByTestId('observation-form')).toBeVisible();
    });
  }
}

// hata-38 (the Observation half): Παρατήρηση is opened ONLY from this plus on Σήμερα (the owner's other screens have no entry; the worker has his own form). So «the plus is hidden» would mean «no way to record an observation».
// Measured on the real page (Demo season, fixed clock): at 320 and 375 px, 568 and 667 px high, the plus never has to hide: there is always a free spot, it hops. This pins it: at every scroll step the plus is visible, on screen above the tab bar,
// is the element a finger would hit at its centre (nothing page-side lies over it), and the menu opened from the middle of the walk offers «Παρατήρηση». If a layout change ever makes the plus hide on a real screen, this goes red and the entry has to move (up), not vanish.
for (const [width, height] of [[320, 568], [320, 667], [375, 667]] as const) {
  test(`on the real Σήμερα the plus never has to hide, so Παρατήρηση stays reachable (${width}x${height})`, async ({ page }) => {
    await fixClock(page);
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await openSettings(page);
    await loadDemoAndSettle(page, 'demo-season-load');
    await expect(page.getByTestId('demo-banner')).toBeVisible();
    await page.locator('nav.tabs [data-tab="today"]').click();
    await expect(page.getByTestId('harvest-open')).toBeAttached();
    let hops = 0; let rest: number | undefined;
    for (let y = 0; ; y += 48) {
      await page.evaluate((v) => new Promise<void>((done) => { window.scrollTo(0, v); requestAnimationFrame(() => requestAnimationFrame(() => done())); }), y);
      await expect.poll(() => page.evaluate(() => document.querySelector('[data-testid=quick-open]')?.getAttribute('data-fab-for') === scrollY + ':' + document.documentElement.scrollHeight), `scroll ${y}: placed`).toBe(true);
      const b = await box(page);
      const top = await page.evaluate(() => { const f = document.querySelector('[data-testid=quick-open]')!; const r = f.getBoundingClientRect(); return document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2)?.closest('[data-testid=quick-open]') === f; });
      expect(b.away, `scroll ${y}: the plus is not hidden`).toBe(false);
      expect(b.live, `scroll ${y}: the plus is visible and tappable`).toBe(true);
      expect(b.t >= 0 && b.b <= b.tab && b.r <= width, `scroll ${y}: on screen above the tab bar`).toBe(true);
      expect(top, `scroll ${y}: nothing lies over the plus`).toBe(true);
      rest ??= b.t; if (b.t !== rest) hops++;
      const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
      if (y >= max) break;
    }
    expect(hops, 'the plus really hops on this page (the walk meets the page buttons)').toBeGreaterThan(0);
    await page.evaluate(() => window.scrollTo(0, Math.floor((document.documentElement.scrollHeight - innerHeight) / 2)));
    await expect.poll(() => page.evaluate(() => document.querySelector('[data-testid=quick-open]')?.getAttribute('data-fab-for') === scrollY + ':' + document.documentElement.scrollHeight)).toBe(true);
    await page.getByTestId('quick-open').click();
    await expect(page.getByTestId('quick-observe')).toBeVisible();
  });
}
