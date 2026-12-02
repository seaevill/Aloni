import { expect, test, type Page } from '@playwright/test';
import { goTab } from './helpers/tabs';
import { fixClock } from './helpers/clock';

// hata-27 (meeting 2026-11-30, M25): a locked chip («🔒 Ρόκα άγνωστο») was clipped in the harvest form at 320/375 px. Every chip must show its whole text: the text is never wider
// or taller than the chip, and the chip keeps its tap height (72 px in the worker view, the normal tap size in the owner form).
// hata-102 (2026-12-03): the test ran on the REAL clock and went red at Athens midnight: the Demo dates follow today, and a chip with a two-digit day («έως Πέμ 10 Δεκ, 09:00») has an unbreakable
// «Πέμ 10 Δεκ,» unit wider than a half-row chip at 320 px (the comma broke off). It was a product bug that only showed on most dates, so the dates are now fixed: the day it broke, two-digit days with
// the widest weekday + month names, and one date in each season. A date that clips on any of them fails the same way on every machine.
const DATES = ['2026-12-03T10:00:00Z', '2026-12-23T10:00:00Z', '2027-02-17T10:00:00Z', '2027-05-26T10:00:00Z', '2027-07-28T10:00:00Z', '2027-09-30T10:00:00Z'];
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
    for (const at of width === 320 ? DATES : DATES.slice(0, 1)) {
      test(`harvest chips (locked ones too) are not clipped: ${view} view, ${width} px, ${at.slice(0, 10)}`, async ({ page }) => {
        await check(page, { width, view, at, lang: 'el' });
      });
    }
  }
}

// the other languages at 320 px (dates and «until» wording differ in length): Turkish and English in the owner form, Hindi in the worker view
for (const at of DATES.slice(0, 2)) {
  for (const [lang, view] of [['tr', 'owner'], ['en', 'owner'], ['hi', 'worker']] as const) {
    test(`harvest chips are not clipped: ${lang} ${view} view, 320 px, ${at.slice(0, 10)}`, async ({ page }) => {
      await check(page, { width: 320, view, at, lang });
    });
  }
}

async function check(page: Page, o: { width: number; view: 'owner' | 'worker'; at: string; lang: string }) {
  await fixClock(page, o.at);
  await page.addInitScript((l) => { try { localStorage.setItem('lang', l); } catch { /* ignore */ } }, o.lang);
  await page.setViewportSize({ width: o.width, height: 700 });
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  if (o.view === 'worker') { await goTab(page, 'more'); await page.getByTestId('open-worker-view').click(); await page.getByTestId('worker-tab-harvest').click(); } else { await page.getByTestId('harvest-open').click(); }
  await expect(page.getByTestId('harvest-chip').first()).toBeVisible();
  const all = await measure(page);
  expect(all.filter((c) => c.locked).length, 'the Demo farm has locked chips (the drawn lock, dt-6: no colour emoji)').toBeGreaterThan(0);
  expect(all.filter((c) => /\p{Nd}/u.test(c.text)).length, 'the dated chips are the ones that clipped: the Demo must have some').toBeGreaterThan(0);
  for (const c of all) {
    expect(c.split, `${c.text}: a word is split over two lines`).toEqual([]);
    expect(c.sw, `${c.text}: wider than its chip`).toBeLessThanOrEqual(c.cw);
    expect(c.sh, `${c.text}: taller than its chip`).toBeLessThanOrEqual(c.ch);
    expect(c.textRight, `${c.text}: text sticks out right`).toBeLessThanOrEqual(c.chipRight);
    expect(c.textBottom, `${c.text}: text sticks out below`).toBeLessThanOrEqual(c.chipBottom);
    expect(c.h, `${c.text}: tap height`).toBeGreaterThanOrEqual(o.view === 'worker' ? TAP_WORKER : TAP_OWNER);
  }
}
