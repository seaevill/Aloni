import { expect, test } from '@playwright/test';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { coveredBy, maxScroll, plusState, scrollTo } from './helpers/bar-plus';

// hata-2 / hata-4 / hata-43 (rewritten for rk-1 b, the «＋» moved into the sticky title bar): nothing may sit on top of the page's own buttons (spray, harvest, plan a job) or of the text of the register line, the «Για κοπή σήμερα» header
// and the loads sentence while they are on screen. Walk the whole page from top to bottom: at every scroll step the plus is in the bar (never floating over the page) and every one of those has itself on top at its centre.
// The old hop machinery (data-fab-for, data-fab-yield) is gone: there is nothing left to place.
const OWN = ['spray-open', 'harvest-open', 'job-open'];
const TEXT = ['today-register', 'cut-head', 'loads-line'];
for (const width of [320, 375, 390]) {
  test(`nothing covers the spray / harvest / job buttons and the plus stays in the bar (${width} px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 667 });
    await page.goto('/');
    await openSettings(page);
    await page.locator('main button.btn').first().click();
    await expect(page.getByTestId('demo-banner')).toBeVisible();
    await page.locator('nav.tabs [data-tab="today"]').click();
    await expect(page.getByTestId('harvest-open')).toBeAttached();
    const max = await maxScroll(page);
    let steps = 0;
    for (let y = 0; ; y += 24) {
      await scrollTo(page, Math.min(y, max));
      const p = await plusState(page);
      expect(p.inBar && p.position !== 'fixed' && p.onScreen && p.hit && p.visible, `scroll ${y}: the plus is in the bar, on screen and reachable (${JSON.stringify(p)})`).toBe(true);
      expect(await coveredBy(page, OWN.map((id) => `[data-testid=${id}]`).join(', ')), `scroll ${y}: something sits on a page button`).toEqual([]);
      steps++;
      if (y >= max) break;
    }
    expect(steps, 'the whole page was walked').toBeGreaterThan(20);
  });
}

// hata-4 / hata-43: the same walk for the TEXT of the page's own «Αρχείο ψεκασμών …» line (ar-2b), the «Για κοπή σήμερα · N φυτεύσεις» header (dv-8) and the loads sentence: every drawn line of them has itself on top.
for (const width of [320, 375, 390]) {
  test(`nothing covers the register line, the «Για κοπή σήμερα» header text or the loads sentence (${width} px)`, async ({ page }) => {
    await fixClock(page);
    await page.setViewportSize({ width, height: 667 });
    await page.goto('/');
    await openSettings(page);
    await loadDemoAndSettle(page, 'demo-season-load');
    await expect(page.getByTestId('demo-banner')).toBeVisible();
    await page.locator('nav.tabs [data-tab="today"]').click();
    for (const id of TEXT) await expect(page.getByTestId(id), `${id} is on the page`).toBeAttached();
    const max = await maxScroll(page);
    for (let y = 0; ; y += 24) {
      await scrollTo(page, Math.min(y, max));
      expect(await coveredBy(page, TEXT.map((id) => `[data-testid=${id}]`).join(', '), true), `scroll ${y}: something sits on the text`).toEqual([]);
      if (y >= max) break;
    }
  });
}

// Escape attempts: a floating box put back over the page is caught even when it covers only PART of a button (its last 30 %, not its centre) or only the end of a text line.
test('escape attempt: a fixed box over only the last 30 % of the spray button and of the loads sentence is reported', async ({ page }) => {
  await fixClock(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('loads-line')).toBeVisible();
  expect(await coveredBy(page, '[data-testid=spray-open]')).toEqual([]);
  expect(await coveredBy(page, '[data-testid=loads-line]', true)).toEqual([]);
  const over = (sel: string, text: boolean) => page.evaluate(([s2, byText]) => {
    const e = document.querySelector(s2 as string)!; let r = e.getBoundingClientRect();
    if (byText) { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let last: Range | null = null; for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent?.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n); last = rg; } r = [...last!.getClientRects()].pop()!; }
    const d = document.createElement('div'); d.style.cssText = `position:fixed;z-index:30;left:${r.left + r.width * 0.7}px;top:${r.top - 2}px;width:${r.width * 0.3 + 4}px;height:${r.height + 4}px;background:#f0f`; document.body.append(d);
  }, [sel, text] as const);
  await over('[data-testid=spray-open]', false);
  expect((await coveredBy(page, '[data-testid=spray-open]')).length, 'the last 30 % of the button is covered').toBeGreaterThan(0);
  await over('[data-testid=loads-line]', true);
  expect((await coveredBy(page, '[data-testid=loads-line]', true)).length, 'the end of the last text line is covered').toBeGreaterThan(0);
});

// The middle of an element: a box 10 px wide in the middle of a long text line, and a 10 px tall band across the upper part of a tall button (both sit between any sample points; the check is an exact intersection).
test('escape attempt: a 10 px box in the middle of the loads sentence and a 10 px band across the spray button are reported', async ({ page }) => {
  await fixClock(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('loads-line')).toBeVisible();
  const put = (l: number, t: number, w: number, h: number) => page.evaluate(([a, b, c, d]) => { const x = document.createElement('div'); x.style.cssText = `position:fixed;z-index:30;left:${a}px;top:${b}px;width:${c}px;height:${d}px;background:#f0f`; document.body.append(x); return x; }, [l, t, w, h] as const);
  const line = await page.evaluate(() => { const e = document.querySelector('[data-testid=loads-line]')!; const q = document.createRange(); q.selectNodeContents(e); const r = [...q.getClientRects()].sort((x, y) => y.width - x.width)[0]!; return { l: r.left, t: r.top, w: r.width, h: r.height }; });
  await put(line.l + line.w * 0.32, line.t - 2, 10, line.h + 4);
  expect((await coveredBy(page, '[data-testid=loads-line]', true)).length, 'a 10 px box in the middle of a long line').toBeGreaterThan(0);
  const btn = (await page.getByTestId('spray-open').boundingBox())!;
  await put(btn.x - 2, btn.y + btn.height * 0.2, btn.width + 4, 10);
  expect((await coveredBy(page, '[data-testid=spray-open]')).length, 'a 10 px band across the upper part of the button').toBeGreaterThan(0);
});
