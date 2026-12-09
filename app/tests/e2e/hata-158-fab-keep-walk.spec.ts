import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// hata-158 (guard NIT 3 of #1227): QuickAdd.tsx says everything that states a REI / PHI / wait / «άγνωστο» state carries data-fab-keep, but the boxes were read only in the «no free spot» fallback (data-fab-over).
// On the normal hop the «+» could land on the held-planting row (today-held) and its «blocked» badge, the cut chips (cut-line), the wait rings and the cut-source text (on main too).
// The claim, on the real hop (nothing injected): wherever the «+» rests on Σήμερα it covers no DRAWN LINE OF TEXT (Range.getClientRects) and no MARK BOX (badge, chip, wait ring) inside any element marked data-fab-keep.
// Covered: every data-fab-keep element of Σήμερα, namely rei-line, urgent, today-held (+ its badge), cut-line (chip), cut-late, cut-source, cut-source-manual, wait-ring. Each walk also asserts the fixture RENDERS the elements (met > 0), so a removed mark is not a silent pass.
// The walk: Demo, fixed clock, every 40 px of the page, 320 / 375 / 390 px, normal and Daylight, labels as shipped (two spray rows edited for cut-late / cut-source-manual as fab-keep-guard does) and every label unsigned; held group closed (as shipped) and open.
type Fixture = 'shipped' | 'unsigned';
const SPRAY_LATE = '55a212bd-f5e8-5cd1-86b2-ed140a7b91e2';
const SPRAY_MANUAL = '68d20f88-3363-58cb-b5b8-7031fe66303e';
const MARKS = '.badge, .chip, .ds-chip, .ds-ring';   // the sign / badge / chip / ring boxes

async function load(page: Page, width: number, sun: boolean, fixture: Fixture, groupOpen: boolean): Promise<void> {
  await fixClock(page);
  await page.setViewportSize({ width, height: 667 });
  await page.goto('/');
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await page.evaluate(([fx, late, manual]) => new Promise<void>((ok, bad) => {
    const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
    o.onsuccess = () => {
      const store = fx === 'unsigned' ? 'label_uses' : 'job_spray'; const tx = o.result.transaction([store], 'readwrite'); const st = tx.objectStore(store); const g = st.getAll();
      g.onsuccess = () => {
        for (const r of g.result as Array<Record<string, unknown>>) {
          if (fx === 'unsigned') st.put({ ...r, sign_off: null });
          else if (r.id === late) st.put({ ...r, flags: [...(Array.isArray(r.flags) ? r.flags : []), 'late_entry'] });
          else if (r.id === manual) st.put({ ...r, phi_source: 'manual' });
        }
      };
      tx.oncomplete = () => ok();
    };
  }), [fixture, SPRAY_LATE, SPRAY_MANUAL] as const);
  await page.reload();
  if (sun) { await openSettings(page); await page.getByTestId('sun-on').click(); await expect(page.locator('html')).toHaveAttribute('data-sun', ''); }
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('harvest-open')).toBeAttached();
  await expect(page.getByTestId('urgent')).toBeAttached();
  if (groupOpen) await page.getByTestId('cut-held-group').evaluate((d) => { (d as HTMLDetailsElement).open = true; });
}

/** What of the marked elements the «+» covers right now: a drawn text line, or a badge / chip / ring box. */
const covered = (page: Page) => page.evaluate((marks) => {
  const fab = document.querySelector('[data-testid=quick-open]')!; const f = fab.getBoundingClientRect();
  const tab = document.querySelector('nav.tabs')!.getBoundingClientRect().top;
  const hit = (q: { left: number; right: number; top: number; bottom: number; width: number; height: number }) => q.width > 0 && q.height > 0 && q.left < f.right && f.left < q.right && q.top < f.bottom && f.top < q.bottom && q.bottom > 0 && q.top < tab;
  const out: string[] = []; const names = new Set<string>();
  for (const box of document.querySelectorAll('section.today [data-fab-keep]')) {
    if (box.closest('.ds-sheet-layer') !== null) continue;
    let folded = false; for (let d = box.closest('details'); d; d = d.parentElement?.closest('details') ?? null) if (!d.open && box.closest('summary')?.parentElement !== d) folded = true;
    if (folded) continue;   // inside a closed <details>: the text has boxes but nothing is painted
    const id = box.getAttribute('data-testid') ?? box.className; const w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (!n.textContent?.trim()) continue; const r = document.createRange(); r.selectNodeContents(n);
      for (const q of r.getClientRects()) if (hit(q)) out.push(`${id} text «${(n.textContent ?? '').trim().slice(0, 24)}»`);
    }
    const self = box.matches(marks) ? [box] : [];
    for (const m of [...self, ...box.querySelectorAll(marks)]) if (hit(m.getBoundingClientRect()) && (m as HTMLElement).checkVisibility()) out.push(`${id} mark ${m.className}`);
    names.add(id);
  }
  return { out: [...new Set(out)], names: [...names] };
}, MARKS);

for (const width of [320, 375, 390]) for (const sun of [false, true]) for (const fixture of ['shipped', 'unsigned'] as const) for (const groupOpen of [false, true]) {
  test(`the «+» at rest covers no safety text line or mark (${width} px${sun ? ', Daylight' : ''}, ${fixture} labels${groupOpen ? ', held group open' : ''})`, async ({ page }) => {
    await load(page, width, sun, fixture, groupOpen);
    const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const met = new Set<string>(); let steps = 0;
    for (let y = 0; ; y += 40) {
      const to = Math.min(y, max);
      await page.evaluate((v) => new Promise<void>((done) => { window.scrollTo(0, v); requestAnimationFrame(() => requestAnimationFrame(() => done())); }), to);
      await expect.poll(() => page.evaluate(() => document.querySelector('[data-testid=quick-open]')?.getAttribute('data-fab-for') === scrollY + ':' + document.documentElement.scrollHeight), `scroll ${to}: placed`).toBe(true);
      const c = await covered(page);
      for (const n of c.names) met.add(n);
      expect(c.out, `scroll ${to}: the «+» covers`).toEqual([]);
      steps++;
      if (y >= max) break;
    }
    expect(steps, 'the whole page was walked').toBeGreaterThan(5);
    for (const must of fixture === 'shipped' && groupOpen ? ['rei-line', 'urgent', 'today-held', 'cut-line', 'wait-ring', 'cut-source'] : ['rei-line', 'urgent', 'today-held', 'cut-line']) expect([...met], `the walk met «${must}»`).toContain(must);
  });
}
