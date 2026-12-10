import { expect, test, type Page } from '@playwright/test';
import { goTab, openWorkerView } from './helpers/tabs';
import { pickWorkerLang } from './helpers/worker-lang';

// ev-64 (4), bekçi NIT on #1197: the worker screen's «ready offline» note (`.offline-note:has(~ [data-testid="worker-app"])`) is a centred pill; it had no horizontal env(),
// so on a phone held sideways its text could run under the notch / the rounded corner. #1197 could not test it (env() is 0 in every browser the tests run), so this file fakes the inset:
// Chromium has a DevTools command for it (Emulation.setSafeAreaInsetsOverride); WebKit has none, so there the same rule is checked in the style sheet itself.
async function openWorker(page: Page, width: number, height: number, lang?: RegExp) {
  await page.setViewportSize({ width, height });
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();     // the Demo farm
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await goTab(page, 'more');
  await openWorkerView(page);
  await expect(page.getByTestId('worker-app')).toBeVisible();
  if (lang) await pickWorkerLang(page, lang);
  await page.evaluate(() => window.__aloniTest?.offlineReady());
  await expect(page.getByTestId('offline-ready')).toBeVisible();
}
const noteBox = (page: Page) => page.evaluate(() => {
  const note = document.querySelector('[data-testid=offline-ready]')!;
  const r = note.getBoundingClientRect();
  const range = document.createRange(); range.selectNodeContents(note);
  const t = range.getBoundingClientRect();      // the TEXT, not the pill
  return { l: r.left, r: r.right, b: r.bottom, w: r.width, tl: t.left, tr: t.right, vw: document.documentElement.clientWidth, vh: innerHeight };
});

for (const width of [375, 320]) {
  test(`ev-64 (4): portrait is unchanged: the worker note is centred, never closer than 16 px to a side, at the same height as before (${width} px)`, async ({ page }) => {
    await openWorker(page, width, 667);
    const m = await noteBox(page);
    expect(Math.abs(m.l - (m.vw - m.r))).toBeLessThan(0.6);               // centred
    expect(m.l).toBeGreaterThanOrEqual(16 - 0.5);                          // never closer than 16 px to a side (the old rule)
    // the old rule: bottom edge = tap-big + 24 + 8 above the viewport bottom (env bottom = 0 here)
    const expectedBottom = m.vh - (await page.evaluate(() => { const p = document.createElement('div'); p.style.cssText = 'position:absolute;block-size:var(--tap-big)'; document.body.append(p); const h = p.getBoundingClientRect().height; p.remove(); return h; })) - 24 - 8;
    expect(Math.abs(m.b - expectedBottom)).toBeLessThan(0.6);
  });
}

test('ev-64 (4): the worker note rule reads the left and right safe-area inset (style-sheet check, runs in every browser)', async ({ page }) => {
  await openWorker(page, 375, 667);
  const rules = await page.evaluate(() => {
    const out: string[] = [];
    for (const sheet of Array.from(document.styleSheets)) for (const r of Array.from((sheet as CSSStyleSheet).cssRules)) {
      if (r instanceof CSSStyleRule && r.selectorText.includes('.offline-note:has(~ [data-testid="worker-app"])') && !r.selectorText.includes('.worker-actions')) out.push(r.cssText);
    }
    return out;
  });
  expect(rules.length).toBeGreaterThan(0);
  const css = rules.join(' ');
  expect(css).toMatch(/safe-area-inset-left/);
  expect(css).toMatch(/safe-area-inset-right/);
});

// a phone held sideways: the real notch is ~44-47 px a side; the second size is a stress one (a pill wider than the room the inset leaves: 568 px minus 2 x 200 is 168 px, the pill wants 189-215) so the rule is proven to bite
for (const [name, lang, width, height, inset] of [
  ['Greek, notch 47 px', undefined, 568, 320, 47],
  ['Hindi, notch 47 px', /हिन्दी/, 568, 320, 47],
  ['Hindi, wide inset 200 px (stress)', /हिन्दी/, 568, 320, 200],
  ['Greek, wide inset 200 px (stress)', undefined, 568, 320, 200],
] as const) {
  test(`ev-64 (4): sideways, the worker note's text stays out of the notch (${name})`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'WebKit has no way to fake a safe-area inset; the style-sheet test above covers it there');
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setSafeAreaInsetsOverride' as never, { insets: { top: 0, left: inset, bottom: 0, right: inset } } as never);
    await openWorker(page, width, height, lang);
    const probe = await page.evaluate(() => { const p = document.createElement('div'); p.style.cssText = 'position:fixed;inset-inline-start:0;inline-size:env(safe-area-inset-left)'; document.body.append(p); const w = p.getBoundingClientRect().width; p.remove(); return w; });
    expect(probe).toBe(inset);                                          // the fake inset is really there
    const m = await noteBox(page);
    expect(m.tl).toBeGreaterThanOrEqual(inset - 0.5);                   // the text starts right of the left notch
    expect(m.tr).toBeLessThanOrEqual(m.vw - inset + 0.5);               // and ends left of the right one
    expect(m.l).toBeGreaterThanOrEqual(inset - 0.5);                    // the pill itself too
    expect(m.r).toBeLessThanOrEqual(m.vw - inset + 0.5);
  });
}
