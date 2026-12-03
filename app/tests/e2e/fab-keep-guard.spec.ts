import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';

// hata-103 (bekçi MUST): the «+» may sit over the page when no free spot exists, so every element that states a REI / PHI / wait / «άγνωστο» / blocked / unsigned state must carry data-fab-keep (or sit inside one that does).
// Guard: the real Σήμερα, season Demo with every label unsigned (many unknown waits, as today-b-preview uses), a fixed clock. A safety text added later without the mark turns this red.
// Fallback: the same page with a full-column data-fab-yield box over the «+» column (as fab-away.spec.ts): the «+» never covers the urgent line or a REI line.
const AFTERNOON = '2026-11-20T10:30:00Z';

const SAFETY = [
  '[data-testid=rei-line]', '[data-testid=urgent]', '[data-testid=today-held]', '[data-testid=wait-ring]', '[data-testid=cut-late]', '[data-testid^=cut-source]', '[data-testid=cut-line]',
  '.badge.blocked', '.badge.unsigned',   // any blocked / unsigned badge inside Σήμερα
];

async function load(page: Page, width: number, height = 667): Promise<void> {
  await page.setViewportSize({ width, height });
  await page.clock.setFixedTime(new Date(AFTERNOON));
  await page.goto('/');
  await openSettings(page);
  await page.getByTestId('demo-season-load').click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('harvest-open')).toBeAttached();
  await expect(page).toHaveURL(/#\/demo\/today$/);
  await page.evaluate(() => new Promise<void>((ok, bad) => {   // every label unsigned: many unknown waits (the fixture today-b-preview uses)
    const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
    o.onsuccess = () => { const tx = o.result.transaction(['label_uses'], 'readwrite'); const st = tx.objectStore('label_uses'); const g = st.getAll(); g.onsuccess = () => { for (const r of g.result as Array<Record<string, unknown>>) st.put({ ...r, sign_off: null }); }; tx.oncomplete = () => ok(); };
  }));
  await page.reload();
  await expect(page.getByTestId('harvest-open')).toBeAttached();
  await expect(page.getByTestId('cut-today')).toBeVisible();
  await expect(page.getByTestId('urgent')).toBeVisible();
  await page.getByTestId('cut-held-group').evaluate((d) => { (d as HTMLDetailsElement).open = true; });   // the held rows are on screen
  await expect(page.getByTestId('cut-line').first()).toBeVisible();
}

test('every safety text on Σήμερα is marked data-fab-keep (or sits inside a marked element)', async ({ page }) => {
  await load(page, 375);
  const r = await page.evaluate((sel) => {
    const all = [...document.querySelectorAll('section.today')[0]!.querySelectorAll(sel.join(', '))];
    const unmarked = all.filter((e) => e.closest('[data-fab-keep]') === null).map((e) => `${e.tagName.toLowerCase()}[${e.getAttribute('data-testid') ?? e.className}] «${(e.textContent ?? '').trim().slice(0, 40)}»`);
    const count = (s: string) => document.querySelectorAll(s).length;
    return { total: all.length, unmarked, rei: count('[data-testid=rei-line]'), urgent: count('[data-testid=urgent]'), held: count('[data-testid=today-held]'), ring: count('[data-testid=wait-ring]'), line: count('[data-testid=cut-line]') };
  }, SAFETY);
  expect(r.rei, 'the fixture has REI lines').toBeGreaterThan(0);
  expect(r.urgent, 'the fixture has the urgent line').toBe(1);
  expect(r.held, 'the fixture has the held count').toBe(1);
  expect(r.ring + r.line, 'the fixture has cut rows').toBeGreaterThan(0);
  expect(r.unmarked, `safety text without data-fab-keep (${r.total} checked)`).toEqual([]);
});

for (const width of [320, 375]) {
  test(`with no free spot the plus never covers the urgent line or a REI line on the real Σήμερα (${width} px)`, async ({ page }) => {
    await load(page, width);
    // the page's own marked buttons are unmarked and ONE box covers the whole plus column above the tab bar: no free spot anywhere, the fallback decides
    await page.evaluate(() => {
      document.querySelectorAll('[data-fab-yield]').forEach((e) => e.removeAttribute('data-fab-yield'));
      const f = document.querySelector('[data-testid=quick-open]') as HTMLElement; f.style.removeProperty('--fab-dy'); const r = f.getBoundingClientRect();
      const tab = document.querySelector('nav.tabs')!.getBoundingClientRect().top;
      const d = document.createElement('div'); d.id = 'h103-wall'; d.setAttribute('data-fab-yield', '');
      d.style.cssText = `position:fixed;z-index:1;left:${r.left - 8}px;width:${r.width + 16}px;top:0;height:${tab}px;pointer-events:none`;
      document.body.append(d);
    });
    let steps = 0; let clear = 0; const touched: string[] = [];
    for (let y = 0; ; y += 40) {
      await page.evaluate((v) => new Promise<void>((done) => { window.scrollTo(0, v); window.dispatchEvent(new Event('resize')); requestAnimationFrame(() => requestAnimationFrame(() => done())); }), y);
      await expect.poll(() => page.evaluate(() => document.querySelector('[data-testid=quick-open]')?.getAttribute('data-fab-for') === scrollY + ':' + document.documentElement.scrollHeight)).toBe(true);
      const s = await page.evaluate(() => {
        const f = document.querySelector('[data-testid=quick-open]')!; const a = f.getBoundingClientRect(); const vh = document.querySelector('nav.tabs')!.getBoundingClientRect().top;
        const hit = [...document.querySelectorAll('[data-fab-keep]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.left < a.right && a.left < r.right && r.top < a.bottom && a.top < r.bottom && r.bottom > 0 && r.top < vh; })
          .map((e) => e.getAttribute('data-testid') ?? e.className);
        return { hit, over: f.hasAttribute('data-fab-over'), live: getComputedStyle(f).visibility !== 'hidden', max: document.documentElement.scrollHeight - innerHeight };
      });
      expect(s.over, `scroll ${y}: the fallback is in use`).toBe(true);
      expect(s.live, `scroll ${y}: the plus is visible`).toBe(true);
      steps += 1; if (s.hit.length === 0) clear += 1; else touched.push(`${y}:${[...new Set(s.hit)].join('+')}`);
      expect(s.hit, `scroll ${y}: the plus covers the urgent line or a REI line`).not.toEqual(expect.arrayContaining(['urgent']));
      expect(s.hit.filter((h) => h === 'rei-line'), `scroll ${y}: a REI line`).toEqual([]);
      if (y >= s.max) break;
    }
    test.info().annotations.push({ type: 'fallback', description: `${width}px: ${clear}/${steps} scroll steps clear of every marked box; covered minimally at: ${touched.join(' ') || 'none'}` });
    console.log(`FALLBACK ${width}px: ${clear}/${steps} steps clear of every data-fab-keep box; minimum overlap at ${touched.join(' ') || 'none'}`);
  });
}
