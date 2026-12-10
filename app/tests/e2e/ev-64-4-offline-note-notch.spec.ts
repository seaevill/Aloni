import { expect, test, type Page } from '@playwright/test';
import { goTab, openWorkerView } from './helpers/tabs';

// ev-64 (4), bekçi NIT on #1197: the worker screen's «ready offline» note (`.offline-note:has(~ [data-testid="worker-app"])`) is a centred pill; it had no horizontal env(),
// so on a phone held sideways its text could run under the notch / the rounded corner. env() is 0 in every browser CI runs (WebKit only), so a real fake-inset test cannot run there:
// the sideways behaviour was checked by hand in Chromium (Emulation.setSafeAreaInsetsOverride, see the PR). What CI keeps: the declaration check below and the portrait-unchanged checks.
async function openWorker(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();     // the Demo farm
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await goTab(page, 'more');
  await openWorkerView(page);
  await expect(page.getByTestId('worker-app')).toBeVisible();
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

// CI runs WebKit only, which cannot fake a safe-area inset (getComputedStyle gives 16px there, env() = 0, and tells nothing). So the guard reads the SPECIFIED declarations of the rule from the CSSOM:
// the start side must be exactly max(16px, env(left)), the end side exactly max(16px, env(right)) (a swap, the old 16px or a missing term fails), and the max width must subtract both.
test('ev-64 (4): the worker note rule keeps out of the notch: the declared inset starts at the left inset, ends at the right one, and the max width takes both', async ({ page }) => {
  await openWorker(page, 375, 667);
  const d = await page.evaluate(() => {
    const strip = (v: string) => v.replace(/\s+/g, '');
    for (const sheet of Array.from(document.styleSheets)) for (const r of Array.from((sheet as CSSStyleSheet).cssRules)) {
      if (r instanceof CSSStyleRule && r.selectorText.includes('worker-app"])') && r.selectorText.includes('.offline-note') && !r.selectorText.includes('.worker-actions')) {
        const st = r.style;     // the shorthand may be kept whole (Chromium, with var()) or split into its two sides (another engine): read both, join the sides
        const both = strip(st.getPropertyValue('inset-inline')) || strip(st.getPropertyValue('inset-inline-start')) + ' ' + strip(st.getPropertyValue('inset-inline-end'));
        return { both, max: strip(st.getPropertyValue('max-inline-size')) };
      }
    }
    return null;
  });
  expect(d).not.toBeNull();
  const L = 'max(var(--sp-16),env(safe-area-inset-left))', R = 'max(var(--sp-16),env(safe-area-inset-right))';
  expect(d!.both.replace(/\s+/g, '')).toBe(`${L}${R}`);                         // start = left, end = right, in this order
  expect(d!.max).toBe(`calc(100%-${L}-${R})`);                                           // the width left over after BOTH sides
});
