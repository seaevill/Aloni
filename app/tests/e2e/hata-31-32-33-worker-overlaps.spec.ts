import { expect, test, type Page } from '@playwright/test';
import { goTab } from './helpers/tabs';
import { pickWorkerLang } from './helpers/worker-lang';

// hata-31 / hata-32 / hata-33 (the worker screen, Demo farm): three things that sat on top of each other. Every check is geometry: bounding boxes, at 320 and 375 px.
//  31: the undo toast (it sits at the TOP of the worker view) never covers the amber Demo strip («Επίδειξη – φανταστικά στοιχεία», safety rule 4), at any scroll position.
//  32: the sticky «Καταγραφή» button never covers a harvest chip: at every scroll position its box meets no chip.
//  33: the «Έτοιμο και χωρίς σήμα» note never covers a tray button (Δουλειές / Συγκομιδή / Σημείωση), in Greek and Hindi.
type Box = { l: number; t: number; r: number; b: number };
const meet = (a: Box, b: Box) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 0.5 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 0.5;

async function openWorker(page: Page, width: number, tab?: 'harvest' | 'observe' | 'jobs', lang?: RegExp) {
  await page.setViewportSize({ width, height: 667 });
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();     // the Demo farm
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await goTab(page, 'more');
  await page.getByTestId('open-worker-view').click();
  await expect(page.getByTestId('worker-app')).toBeVisible();
  if (lang) await pickWorkerLang(page, lang);
  if (tab && tab !== 'jobs') await page.getByTestId(`worker-tab-${tab}`).click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
}
const scrollTo = (page: Page, y: number) => page.evaluate((v) => new Promise<void>((done) => { window.scrollTo(0, v); requestAnimationFrame(() => requestAnimationFrame(() => done())); }), y);
const stops = (page: Page) => page.evaluate(() => { const max = document.documentElement.scrollHeight - innerHeight; return [0, Math.round(max / 3), Math.round((2 * max) / 3), max]; });

for (const width of [320, 375]) {
  test(`hata-31: the worker's undo toast never covers the Demo strip, at any scroll position (${width} px)`, async ({ page }) => {
    await openWorker(page, width, 'observe');
    await page.getByRole('button', { name: 'Κάτω Κάμπος' }).click();
    await page.getByTestId('kind-pest').click();
    await page.getByTestId('observe-save').click();
    await expect(page.getByTestId('toast')).toBeVisible();
    for (const y of await page.evaluate(() => [0, 200, 400, 99999])) {
      await scrollTo(page, y);
      const m = await page.evaluate(() => {
        const box = (e: Element | null) => { if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
        return { toast: box(document.querySelector('[data-testid=toast]')), strip: box(document.querySelector('[data-testid=demo-banner]')) };
      });
      if (!m.toast || !m.strip) throw new Error('no box');
      const inView = m.strip.t >= 0 && m.strip.b <= 667;
      if (inView) expect(meet(m.toast, m.strip), `scroll ${y}: toast ${JSON.stringify(m.toast)} vs Demo strip ${JSON.stringify(m.strip)}`).toBe(false);
    }
    // the strip itself must be reachable at the top of the screen while it is stuck there: scroll until it sticks, then the toast sits clear of it
    await scrollTo(page, 99999);
    const stuck = await page.evaluate(() => ({ strip: document.querySelector('[data-testid=demo-banner]')!.getBoundingClientRect(), toast: document.querySelector('[data-testid=toast]')!.getBoundingClientRect() }));
    expect(stuck.toast.top, 'the toast is below the stuck Demo strip').toBeGreaterThanOrEqual(stuck.strip.bottom - 0.5);
  });
}

for (const width of [320, 375]) {
  test(`hata-32: the «Καταγραφή» button never covers a harvest chip while a crop is being chosen (${width} px)`, async ({ page }) => {
    await openWorker(page, width, 'harvest');
    await expect(page.getByTestId('harvest-chip').first()).toBeVisible();
    const save = page.getByTestId('harvest-save');
    await expect(save).toBeAttached();
    let steps = 0;
    for (let y = 0; ; y += 40) {
      await scrollTo(page, y);
      const m = await page.evaluate(() => {
        const box = (e: Element) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
        return { save: box(document.querySelector('[data-testid=harvest-save]')!), chips: [...document.querySelectorAll('[data-testid=harvest-chip]')].map((c) => ({ ...box(c), text: (c as HTMLElement).innerText.replace(/\s+/g, ' ') })), y: Math.round(scrollY), max: document.documentElement.scrollHeight - innerHeight };
      });
      const hit = m.chips.filter((c) => meet(c, m.save)).map((c) => c.text);
      expect(hit, `scroll ${m.y}: the Καταγραφή button (${Math.round(m.save.t)}–${Math.round(m.save.b)}) covers`).toEqual([]);
      steps++;
      if (y >= m.max) break;
    }
    expect(steps, 'the walk covered a long page').toBeGreaterThan(10);
    // once a crop is chosen the button is the next step and sticks above the tray again (the committed W2 scroll budget counts on it)
    await scrollTo(page, 0);
    await page.getByTestId('harvest-chip').first().click();
    await expect(save).toHaveAttribute('data-picked', '');
    expect(await save.evaluate((e) => getComputedStyle(e).position), 'sticks once a crop is chosen').toBe('sticky');
  });
}

for (const [name, lang] of [['Greek', undefined], ['Hindi', /हिन्दी/]] as const) {
  for (const width of [320, 375]) {
    for (const tab of ['jobs', 'harvest', 'observe'] as const) {
      test(`hata-33: the «ready offline» note never covers a tray button (${name}, ${tab}, ${width} px)`, async ({ page }) => {
        await openWorker(page, width, tab, lang);
        for (const y of await stops(page)) {
          await scrollTo(page, y);
          await page.evaluate(() => window.__aloniTest?.offlineReady());
          const note = page.getByTestId('offline-ready');
          await expect(note).toBeAttached();
          // an open form (the harvest tab) hides the note on purpose (body[data-form]): nothing to cover there. On the other tabs it must show, or this test would pass by seeing nothing.
          if (tab === 'harvest') { await expect(note).toBeHidden(); continue; }
          await expect(note).toBeVisible();
          const m = await page.evaluate(() => {
            const box = (e: Element) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
            return { note: box(document.querySelector('[data-testid=offline-ready]')!), tray: [...document.querySelectorAll('[data-testid=worker-actions] button')].map(box) };
          });
          expect(m.tray.length, 'two buttons on home, the one «Επιστροφή» inside a form').toBe(tab === 'jobs' ? 2 : 1);
          m.tray.forEach((b, i) => expect(meet(m.note, b), `scroll ${y}: note ${JSON.stringify(m.note)} covers tray button ${i} ${JSON.stringify(b)}`).toBe(false));
          await page.evaluate(() => document.dispatchEvent(new MouseEvent('click')));   // a touch (when it ends) dismisses the note; the next stop shows it again
          await expect(note).toHaveCount(0);
        }
      });
    }
  }
}
