import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// dl-1 (3/10), CI WebKit: the block was drawn from the rows that had loaded SO FAR. The harvests load on their own, so for a moment it said «Σήμερα δεν έχει γραφτεί καμία κοπή» without the
// last-cut line (and could say «no cut» while the harvests were still on their way). It must appear once, complete, only after every table it reads has loaded.
test('the block is never drawn from half-loaded data (slow phone): every version of it that ever appears has the same sentences', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.addInitScript(() => {
    const seen: string[] = []; const w = window as unknown as { __wh: string[]; __none: number; __both: number; __counts: string[] }; w.__wh = seen; w.__none = 0; w.__both = 0; w.__counts = [];
    new MutationObserver(() => {
      const b = document.querySelector('[data-testid="what-happened"]'); const n = document.querySelector('[data-testid="today-who-none"]'); const m = document.querySelector('[data-testid="today-who-more"] summary');
      const t = b ? (b as HTMLElement).innerText : ''; if (t !== '' && seen[seen.length - 1] !== t) seen.push(t);
      if (n) w.__none++; if (n && b) w.__both++;
      const c = m ? (m as HTMLElement).innerText.trim() : ''; if (c !== '' && w.__counts[w.__counts.length - 1] !== c) w.__counts.push(c);
    }).observe(document, { subtree: true, childList: true, characterData: true });
  });
  // a slow phone without CDP (WebKit has none): every IndexedDB read answers after a FIXED delay, the harvests last (the real race), the phone's saved destinations (settings) in between
  await page.addInitScript(() => {
    const DELAY: Record<string, number> = { job_harvest: 900, settings: 500, job_spray: 150, jobs: 250, job_plantings: 350, workers: 450 };
    const own = Object.getOwnPropertyDescriptor(IDBRequest.prototype, 'onsuccess')!;
    Object.defineProperty(IDBRequest.prototype, 'onsuccess', { configurable: true, get() { return own.get!.call(this); }, set(h: ((this: IDBRequest, ev: Event) => unknown) | null) {
      const src = this.source as IDBIndex | IDBObjectStore | null; const store = src instanceof IDBIndex ? src.objectStore.name : src instanceof IDBObjectStore ? src.name : '';
      const ms = DELAY[store] ?? 0;
      own.set!.call(this, typeof h === 'function' && ms > 0 ? function (this: IDBRequest, ev: Event) { setTimeout(() => h.call(this, ev), ms); } : h);
    } });
  });
  if (browserName === 'chromium') await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: 4 });   // an extra, never needed
  await page.reload();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('what-happened')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('today-who-more')).toBeVisible();
  await page.waitForTimeout(1500);
  const seen = await page.evaluate(() => (window as unknown as { __wh: string[] }).__wh);
  const more = await page.evaluate(() => { const w = window as unknown as { __none: number; __both: number; __counts: string[] }; return { none: w.__none, both: w.__both, counts: w.__counts }; });
  expect(more.none, '«nothing recorded today» never shows on a day that has records, not even while loading').toBe(0);
  expect(more.both, '«nothing recorded» and the sentences are never on screen together').toBe(0);
  expect(more.counts, 'the count on the fold only ever has one value').toHaveLength(1);
  expect(seen, 'the block appeared in more than one version').toHaveLength(1);
  expect(seen[0]).toContain('Η τελευταία κοπή');
});
