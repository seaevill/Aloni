import { coveredBy, maxScroll, plusState, scrollTo } from './helpers/bar-plus';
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

// Guard 2 (rewritten for rk-1 b). The old guard forced the floating plus into a «no free spot» wall and bounded how much of a cut chip it could cover (≤4 steps, ≤25 % of the plus): «minimise, not avoid».
// With the plus in the sticky title bar there is no fallback and nothing to minimise: the claim is the strict one. At every scroll step NOTHING sits on a safety text line, a chip, a badge or a wait ring of Σήμερα (each has itself on top at its centre),
// and the plus is in the bar and reachable. Both fixtures, 320 and 375 px, the held group open so the chips are on screen.
const NEVER = ['urgent', 'rei-line', 'today-held', 'wait-ring', 'cut-late', 'cut-source', 'cut-source-manual'];
for (const fixture of ['unsigned', 'signed'] as const) for (const width of [320, 375]) {
  test(`nothing ever sits on a safety line or a cut chip, ${fixture} fixture (${width} px)`, async ({ page }) => {
    await load(page, width, 'today', fixture);
    const max = await maxScroll(page);
    let steps = 0; const seen = new Set<string>();
    for (let y = 0; ; y += 40) {
      await scrollTo(page, Math.min(y, max));
      expect(await coveredBy(page, '[data-fab-keep]', true), `scroll ${y}: something sits on a marked safety text`).toEqual([]);
      expect(await coveredBy(page, '.badge, .chip, .ds-chip, .ds-ring'), `scroll ${y}: something sits on a badge, chip or ring`).toEqual([]);
      const p = await plusState(page); expect(p.inBar && p.hit && p.visible, `scroll ${y}: the plus is in the bar and reachable`).toBe(true);
      (await page.evaluate(() => [...document.querySelectorAll('[data-fab-keep]')].map((e) => e.getAttribute('data-testid') ?? ''))).forEach((n) => seen.add(n));
      steps += 1;
      if (y >= max) break;
    }
    expect(steps, 'the whole page was walked').toBeGreaterThan(5);
    for (const n of MUST.today[fixture].filter((i) => NEVER.includes(i))) expect(seen.has(n), `the walk met «${n}» (else the check above proves nothing)`).toBe(true);
  });
}
