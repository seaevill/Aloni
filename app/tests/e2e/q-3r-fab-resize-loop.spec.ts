import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { loadDemoAndSettle } from './helpers/demo';
import { openSettings } from './helpers/tabs';

// q-3r: the page grew (a late section of Σήμερα) in the SAME frame step in which the «＋»'s ResizeObserver had just been told the size of <body>. The engine cannot deliver a second size of the
// same element in that step and reports «ResizeObserver loop completed with undelivered notifications.» (WebKit CI, about 1 in 600 loads; the phone's error log hears it too).
// Here the growth is put exactly there, every time: right after the app's own callback for <body> has returned. Nothing is filtered out of the errors.
test.describe.configure({ retries: 0 });
test.use({ serviceWorkers: 'block' });

type Probe = { __grow?: boolean; __told: number; __errors: string[] };
const HOOK = `(() => {
  window.__told = 0; window.__errors = [];
  window.addEventListener('error', (e) => window.__errors.push(String(e.message)));
  const grow = () => { const d = document.createElement('div'); d.style.height = '40px'; document.body.append(d); };
  window.__addRoom = grow;
  const Real = window.ResizeObserver;
  window.ResizeObserver = class extends Real {
    constructor(cb) { super((entries, o) => { cb(entries, o); if (!entries.some((x) => x.target === document.body)) return; window.__told += 1; if (window.__grow) { window.__grow = false; grow(); } }); }
  };
})();`;
const addRoom = (page: Page, again: boolean): Promise<void> => page.evaluate((g) => { const w = window as unknown as Probe & { __addRoom: () => void }; w.__grow = g; w.__addRoom(); }, again);
const read = <K extends keyof Probe>(page: Page, key: K): Promise<Probe[K]> => page.evaluate((k) => (window as unknown as Probe)[k as K], key) as Promise<Probe[K]>;
const frames = (page: Page): Promise<void> => page.evaluate(() => new Promise<void>((ok) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => ok())))));
const placed = (page: Page): Promise<boolean> => page.getByTestId('quick-open').evaluate((f) => (f as HTMLElement).dataset.fabFor === `${scrollY}:${document.documentElement.scrollHeight}`);

test('the page grows right after the «＋» was told the body size: no loop error, and the «＋» still follows the page', async ({ page }) => {
  await page.addInitScript(HOOK);
  const errors = await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page);
  await expect(page.getByTestId('cut-today')).toBeVisible();
  await expect.poll(() => placed(page)).toBe(true);
  await frames(page);
  await addRoom(page, true);
  await expect.poll(() => read(page, '__grow')).toBe(false);   // the second growth did happen inside the step
  await frames(page);
  expect(await read(page, '__errors')).toEqual([]);
  await expect.poll(() => placed(page)).toBe(true);             // placed for the page WITH both blocks
  const told = await read(page, '__told');
  await addRoom(page, false);                                   // and it is still watching
  await expect.poll(() => read(page, '__told')).toBeGreaterThan(told);
  await expect.poll(() => placed(page)).toBe(true);
  expect(errors).toEqual([]);
});
