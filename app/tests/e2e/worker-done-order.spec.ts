import { expect, test, type Page } from '@playwright/test';
import { DAY_MS, TEST_NOW } from '../helpers/clock';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { pickWorkerLang } from './helpers/worker-lang';
import { loadDemoAndSettle } from './helpers/demo';

// ev-65 (1): the «Έχουν γίνει» list is newest first. Only the helper `newestFirst` was unit-tested; removing its call in WorkerApp.tsx turned no test red.
// Three finished jobs of ONE worker, each with its own product name (so a row is told apart in any language) and its own time.
// The rows are stored so that the order the phone reads them in (by key) is NOT the newest-first order: key order is middle, oldest, newest.
test.use({ serviceWorkers: 'block' });

const STORED = [['ev65-a', 'Δοκιμή Β', -2], ['ev65-b', 'Δοκιμή Γ', -5], ['ev65-c', 'Δοκιμή Α', -1]] as const;   // [job id, product name, days before now]; fictional names
const NEWEST_FIRST = ['Δοκιμή Α', 'Δοκιμή Β', 'Δοκιμή Γ'];

async function addFinishedJobs(page: Page): Promise<void> {
  await page.evaluate(([stored, now, day]) => new Promise<void>((done, fail) => {
    const r = indexedDB.open('aloni');
    r.onerror = () => fail(r.error);
    r.onsuccess = () => {
      const tx = r.result.transaction(['jobs', 'products', 'workers'], 'readwrite');
      const workers = tx.objectStore('workers').getAll();
      workers.onsuccess = () => {
        const nikos = (workers.result as { id: string; name: string }[]).find((w) => w.name === 'Νίκος')!;
        const jobs = tx.objectStore('jobs').getAll();
        jobs.onsuccess = () => {
          const base = (jobs.result as Record<string, unknown>[]).find((j) => j.kind === 'spray' && j.worker_id === nikos.id)!;
          const prods = tx.objectStore('products').getAll();
          prods.onsuccess = () => {
            const pbase = (prods.result as Record<string, unknown>[])[0]!;
            for (const [id, name, days] of stored) {
              tx.objectStore('products').put({ ...pbase, id: `${id}-p`, name, name_el: name, name_en: name, name_tr: name });
              tx.objectStore('jobs').put({ ...base, id, product_id: `${id}-p`, status: 'done', done_at: new Date(now + days * day).toISOString(), deleted_at: null });
            }
          };
        };
      };
      tx.oncomplete = () => done();
      tx.onerror = () => fail(tx.error);
    };
  }), [STORED, Date.parse(TEST_NOW), DAY_MS] as const);
}

for (const [lng, name] of [['el', null], ['hi', 'हिन्दी']] as const) {
  test(`${lng}: «Έχουν γίνει» lists three finished jobs newest first (stored in another order)`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 375, height: 812 });
    await fixClock(page); await iphone(page); await openSettings(page);
    await loadDemoAndSettle(page, 'demo-season-load');
    await addFinishedJobs(page);
    await goTab(page, 'more'); await page.getByTestId('open-worker-view').click(); await page.getByRole('button', { name: 'Νίκος' }).click();
    await expect(page.getByTestId('worker-app')).toBeVisible();
    if (name) await pickWorkerLang(page, name);
    await expect(page.getByTestId('worker-job').first()).toBeVisible();
    await page.getByTestId('worker-done-summary').click();
    const rows = page.getByTestId('worker-done').getByTestId('worker-finished');
    await expect(rows.filter({ hasText: 'Δοκιμή' })).toHaveCount(3);
    const mine = (await rows.allInnerTexts()).map((t) => NEWEST_FIRST.find((n) => t.includes(n))).filter(Boolean);
    expect(mine, 'newest first by the time done, not the stored order').toEqual(NEWEST_FIRST);
  });
}
