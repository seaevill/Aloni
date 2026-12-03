import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';

// hata-103 (bekçi MUST, twice): the «+» may sit over the page when no free spot exists, so every element that states a REI / PHI / wait / «άγνωστο» / blocked / unsigned state must carry data-fab-keep (or sit inside one that does).
// Guard 1 (marks): the real Σήμερα AND the ?today=b preview, each in two fixtures. Season Demo, fixed clock.
//   'unsigned': every label unsigned (many unknown waits, as today-b-preview uses): the urgent line, REI lines, the held count, unknown rows, «+N».
//   'signed':   the Demo season as it ships (signed labels, so the wait rings run and the «από … / πηγή» lines draw), plus two spray rows changed in IndexedDB the way the app writes them:
//               one with the late-entry flag (→ cut-late) and one with phi_source 'manual' (→ cut-source-manual). Demo farm only.
//   Each fixture must RENDER every element it claims to cover (count > 0), so a mark that is removed from one of them turns a test red; the PR body lists the mutation runs.
// Guard 2 (fallback): with a full-column box over the «+» column (as fab-away.spec.ts) the «+» never covers the urgent line, a REI line, the held count, a wait ring, a late or source text,
//   and covers the cut chips as little as the page allows (bounded below). On ?today=b the floating «+» is not drawn (today-b.css), and «Καταγραφή» opens the same list.
const AFTERNOON = '2026-11-20T10:30:00Z';
type Fixture = 'unsigned' | 'signed';
type Layout = 'today' | 'b';

const SAFETY = [
  '[data-testid=rei-line]', '[data-testid=urgent]', '[data-testid=today-held]', '[data-testid=wait-ring]', '[data-testid=cut-late]', '[data-testid^=cut-source]', '[data-testid=cut-line]',
  '.badge.blocked', '.badge.unsigned',   // any blocked / unsigned badge inside Σήμερα
];
const SAFETY_B = [...SAFETY, '[data-safety]', '[data-testid=b-rei]', '[data-testid=b-unknown]', '[data-testid=b-unknown-more]', '[data-testid=b-held]'];

/** What each fixture must render (count > 0) on each layout: together they cover rei-line, urgent, today-held, wait-ring, cut-late, cut-source, cut-source-manual, cut-line, and the ?today=b lines. */
const MUST: Record<Layout, Record<Fixture, string[]>> = {
  today: {
    unsigned: ['rei-line', 'urgent', 'today-held', 'cut-line'],
    signed: ['rei-line', 'urgent', 'today-held', 'wait-ring', 'cut-late', 'cut-source', 'cut-source-manual', 'cut-line'],
  },
  b: {
    unsigned: ['b-rei', 'b-unknown', 'b-unknown-more', 'b-held', 'cut-line'],
    signed: ['b-rei', 'b-unknown', 'b-held', 'wait-ring', 'cut-late', 'cut-source', 'cut-source-manual', 'cut-line'],
  },
};
const SPRAY_LATE = '55a212bd-f5e8-5cd1-86b2-ed140a7b91e2';     // Demo season: the spray that ends the wait of Σέσκουλα (Μεγάλος Κάμπος)
const SPRAY_MANUAL = '68d20f88-3363-58cb-b5b8-7031fe66303e';   // Demo season: the spray that ends the wait of Σπανάκι (Πευκάκια)

async function load(page: Page, width: number, layout: Layout, fixture: Fixture, height = 667): Promise<void> {
  await page.setViewportSize({ width, height });
  await page.clock.setFixedTime(new Date(AFTERNOON));
  await page.goto(layout === 'b' ? '/?today=b' : '/');
  await openSettings(page);
  await page.getByTestId('demo-season-load').click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('harvest-open')).toBeAttached();
  await expect(page).toHaveURL(/#\/demo\/today$/);
  await page.evaluate(([fx, late, manual]) => new Promise<void>((ok, bad) => {   // the rows are edited in IndexedDB, as the existing e2e specs do (the app reads them back on reload)
    const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
    o.onsuccess = () => {
      const store = fx === 'unsigned' ? 'label_uses' : 'job_spray'; const tx = o.result.transaction([store], 'readwrite'); const st = tx.objectStore(store); const g = st.getAll();
      g.onsuccess = () => {
        for (const r of g.result as Array<Record<string, unknown>>) {
          if (fx === 'unsigned') st.put({ ...r, sign_off: null });   // every label unsigned: many unknown waits
          else if (r.id === late) st.put({ ...r, flags: [...(Array.isArray(r.flags) ? r.flags : []), 'late_entry'] });
          else if (r.id === manual) st.put({ ...r, phi_source: 'manual' });
        }
      };
      tx.oncomplete = () => ok();
    };
  }), [fixture, SPRAY_LATE, SPRAY_MANUAL] as const);
  await page.reload();
  await expect(page.getByTestId('harvest-open')).toBeAttached();
  await expect(page.getByTestId('cut-today')).toBeVisible();
  if (layout === 'b') await expect(page.getByTestId('b-ledger')).toBeVisible();
  await expect(page.getByTestId('urgent')).toBeAttached();
  await page.getByTestId('cut-held-group').evaluate((d) => { (d as HTMLDetailsElement).open = true; });   // the held rows are on screen
  await expect(page.getByTestId('cut-line').first()).toBeVisible();
}

for (const layout of ['today', 'b'] as const) for (const fixture of ['unsigned', 'signed'] as const) {
  test(`every safety text on ${layout === 'b' ? 'Σήμερα ?today=b' : 'Σήμερα'} is marked data-fab-keep, ${fixture} fixture, and the fixture renders each one`, async ({ page }) => {
    await load(page, 375, layout, fixture);
    const r = await page.evaluate(([sel, ids]) => {
      const shown = (e: Element) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
      const all = [...document.querySelectorAll('section.today')[0]!.querySelectorAll(sel.join(', '))];
      const unmarked = all.filter((e) => e.closest('[data-fab-keep]') === null).map((e) => `${e.tagName.toLowerCase()}[${e.getAttribute('data-testid') ?? e.className}] «${(e.textContent ?? '').trim().slice(0, 40)}»`);
      const counts: Record<string, number> = {}; for (const i of ids) counts[i] = [...document.querySelectorAll(`[data-testid=${i}]`)].filter(shown).length;
      return { total: all.length, unmarked, counts };
    }, [layout === 'b' ? SAFETY_B : SAFETY, MUST[layout][fixture]] as const);
    for (const i of MUST[layout][fixture]) expect(r.counts[i], `the ${fixture} fixture renders «${i}» on screen (else the mark on it is not guarded)`).toBeGreaterThan(0);
    expect(r.unmarked, `safety text without data-fab-keep (${r.total} checked)`).toEqual([]);
  });
}

// The «+» covers the cut chips (data-fab-keep="chip") as little as the page allows: «minimise, not avoid» (the plus is the only path to Παρατήρηση and the page scrolls under it). It covers a chip only on
// a step where no spot clears every other marked box. Before the flush spots and the chip tier (9b0ac6e) the plus touched a chip on 9 of 56 steps at 320 px; measured now (Chromium, 2026-12-03):
// 0 steps at 320 px in both fixtures, 0 at 375 px unsigned, 2 of 54 at 375 px signed (8% of the plus). The bounds leave room for WebKit's text metrics, and are 7% of a walk, not 16%.
const CHIP_STEPS: Record<number, number> = { 320: 4, 375: 4 };      // the most scroll steps (of the whole walk, 50-65) on which the plus may touch a cut chip
const CHIP_AREA = 0.25;                                             // and the most of the plus's own area that chips may take on any one step
const NEVER = ['urgent', 'rei-line', 'today-held', 'wait-ring', 'cut-late', 'cut-source', 'cut-source-manual'];

for (const fixture of ['unsigned', 'signed'] as const) for (const width of [320, 375]) {
  test(`with no free spot the plus never covers a safety line and covers the cut chips at most ${CHIP_STEPS[width]} steps, ${fixture} fixture (${width} px)`, async ({ page }) => {
    await load(page, width, 'today', fixture);
    // the page's own marked buttons are unmarked and ONE box covers the whole plus column above the tab bar: no free spot anywhere, the fallback decides
    await page.evaluate(() => {
      document.querySelectorAll('[data-fab-yield]').forEach((e) => e.removeAttribute('data-fab-yield'));
      const f = document.querySelector('[data-testid=quick-open]') as HTMLElement; f.style.removeProperty('--fab-dy'); const r = f.getBoundingClientRect();
      const tab = document.querySelector('nav.tabs')!.getBoundingClientRect().top;
      const d = document.createElement('div'); d.id = 'h103-wall'; d.setAttribute('data-fab-yield', '');
      d.style.cssText = `position:fixed;z-index:1;left:${r.left - 8}px;width:${r.width + 16}px;top:0;height:${tab}px;pointer-events:none`;
      document.body.append(d);
      window.dispatchEvent(new Event('resize'));
    });
    await expect(page.getByTestId('quick-open')).toHaveAttribute('data-fab-over', /.*/);   // placed against the wall (not the stale placement from before it)
    let steps = 0; let clear = 0; let chipSteps = 0; let chipMax = 0; const touched: string[] = []; const seen = new Set<string>();
    for (let y = 0; ; y += 40) {
      await page.evaluate((v) => new Promise<void>((done) => { window.scrollTo(0, v); window.dispatchEvent(new Event('resize')); requestAnimationFrame(() => requestAnimationFrame(() => done())); }), y);
      await expect.poll(() => page.evaluate(() => document.querySelector('[data-testid=quick-open]')?.getAttribute('data-fab-for') === scrollY + ':' + document.documentElement.scrollHeight)).toBe(true);
      const s = await page.evaluate(() => {
        const f = document.querySelector('[data-testid=quick-open]')!; const a = f.getBoundingClientRect(); const vh = document.querySelector('nav.tabs')!.getBoundingClientRect().top;
        const hit = [...document.querySelectorAll('[data-fab-keep]')].map((e) => ({ id: e.getAttribute('data-testid') ?? e.className, r: e.getBoundingClientRect() }))
          .filter(({ r }) => r.width > 0 && r.height > 0 && r.left < a.right && a.left < r.right && r.top < a.bottom && a.top < r.bottom && r.bottom > 0 && r.top < vh);
        const share = hit.filter((h) => h.id === 'cut-line').reduce((n, { r }) => n + Math.max(0, Math.min(a.right, r.right) - Math.max(a.left, r.left)) * Math.max(0, Math.min(a.bottom, r.bottom) - Math.max(a.top, r.top)), 0) / (a.width * a.height);
        const present = [...document.querySelectorAll('[data-fab-keep]')].map((e) => e.getAttribute('data-testid') ?? '');
        return { hit: hit.map((h) => h.id), share, present, over: f.hasAttribute('data-fab-over'), live: getComputedStyle(f).visibility !== 'hidden', max: document.documentElement.scrollHeight - innerHeight };
      });
      expect(s.over, `scroll ${y}: the fallback is in use`).toBe(true);
      expect(s.live, `scroll ${y}: the plus is visible`).toBe(true);
      steps += 1; if (s.hit.length === 0) clear += 1; else touched.push(`${y}:${[...new Set(s.hit)].join('+')}`);
      s.present.forEach((p) => seen.add(p));
      if (s.hit.includes('cut-line')) chipSteps += 1; chipMax = Math.max(chipMax, s.share);
      for (const n of NEVER) expect(s.hit.filter((h) => h === n), `scroll ${y}: the plus covers «${n}»`).toEqual([]);
      if (y >= s.max) break;
    }
    test.info().annotations.push({ type: 'fallback', description: `${width}px ${fixture}: ${clear}/${steps} scroll steps clear of every marked box; cut chips touched on ${chipSteps} steps (most of the plus's area: ${chipMax.toFixed(2)}); ${touched.join(' ') || 'none'}` });
    console.log(`FALLBACK ${width}px ${fixture} (Σήμερα): ${clear}/${steps} steps clear of every data-fab-keep box; cut-line touched on ${chipSteps} steps, at most ${(chipMax * 100).toFixed(0)}% of the plus; minimum overlap at ${touched.join(' ') || 'none'}`);
    for (const n of MUST.today[fixture].filter((i) => NEVER.includes(i))) expect(seen.has(n), `the walk met «${n}» (else the «never covers» check above proves nothing)`).toBe(true);
    expect(chipSteps, `the plus touches a cut chip on ${chipSteps} of ${steps} steps (minimise, not avoid: the plus is the only path to Παρατήρηση and the page scrolls under it)`).toBeLessThanOrEqual(CHIP_STEPS[width]!);
    expect(chipMax, 'the most of the plus a cut chip covers').toBeLessThanOrEqual(CHIP_AREA);
  });
}

for (const width of [320, 375]) {
  test(`?today=b: the floating plus is not drawn, and «Καταγραφή» opens the same add list (${width} px)`, async ({ page }) => {
    await load(page, width, 'b', 'signed');
    const drawn = await page.getByTestId('quick-open').evaluate((e) => { const b = e.getBoundingClientRect(); return getComputedStyle(e).display !== 'none' && b.width > 0; });
    console.log(`FALLBACK ${width}px (?today=b): the floating plus is ${drawn ? 'DRAWN' : 'not drawn (today-b.css: display none)'}; the marked lines are guarded by the marks test`);
    expect(drawn, 'the floating plus is not drawn on ?today=b: if it is, walk it like Σήμερα (add the layout to the fallback loop above)').toBe(false);
    await page.getByTestId('b-add').click();
    await expect(page.getByTestId('quick-observe')).toBeVisible();   // Παρατήρηση stays one tap from the first screen
  });
}
