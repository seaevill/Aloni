import { expect, test, type Page } from '@playwright/test';
import { openHistory, setup, spray } from './helpers/farm';
import { iphone } from './helpers/iphone';
import { goTab } from './helpers/tabs';

// hata-168c (part 4 of hata-168): a correction and a typed waiting period closed without waiting for the screen to re-read the sprays, and «Σήμερα» behind them was not marked stale
// (a Back during a slow read drew it from the rows before the change). Slow index reads stand for a slow phone (as in hata-168-spray-wait.spec.ts).

async function slow(page: Page, tables: string[], ms: number): Promise<void> {
  await page.evaluate(({ tables, ms }) => {
    const w = window as unknown as { __late: number }; w.__late = 0;
    const own = Object.getOwnPropertyDescriptor(IDBRequest.prototype, 'onsuccess')!;
    Object.defineProperty(IDBRequest.prototype, 'onsuccess', { configurable: true, get() { return own.get!.call(this); }, set(h: ((this: IDBRequest, ev: Event) => unknown) | null) {
      const src = this.source as unknown; const store = src instanceof IDBIndex ? src.objectStore.name : '';
      own.set!.call(this, typeof h === 'function' && tables.includes(store) ? function (this: IDBRequest, ev: Event) { w.__late++; setTimeout(() => { h.call(this, ev); }, ms); } : h);
    } });
  }, { tables, ms });
}
/** The save has written its record and the screen is re-reading it. */
const reading = (page: Page) => page.waitForFunction(() => (window as unknown as { __late: number }).__late > 0);

/** A real farm with `sprayings` recorded sprayings, on «Ιστορικό». */
async function recorded(page: Page, signed: boolean, sprayings = 1): Promise<void> {
  await iphone(page);
  await setup(page, signed);
  for (let i = 0; i < sprayings; i++) {
    await spray(page);
    await page.getByTestId('spray-save').click();
    await expect(page.getByTestId('spray-saved')).toBeVisible();
    await expect(page.getByTestId('spray-open')).toBeVisible();
  }
  await openHistory(page);
  await expect(page.getByTestId('spray')).toHaveCount(sprayings);
}

const forms = {
  'correction': { signed: true, root: 'spray-correction', save: 'corr-save', fill: async (page: Page) => {
    await page.getByTestId('spray-correct-open').first().click();
    await page.getByTestId('corr-reason').fill('typed wrong');
  } },
  'waiting-period entry': { signed: false, root: 'wait-entry', save: 'wait-save', fill: async (page: Page) => {
    await page.getByTestId('wait-open').click();
    await page.getByTestId('wait-phi').fill('7'); await page.getByTestId('wait-rei').fill('24'); await page.getByTestId('wait-reason').fill('από την ετικέτα');
  } },
} as const;

for (const [name, f] of Object.entries(forms)) {
  test(`(4) ${name}: «Ακύρωση» is off while the save waits, and «Σήμερα» says it is loading instead of drawing the old rows`, async ({ page }) => {
    await recorded(page, f.signed);
    await f.fill(page);
    await slow(page, ['job_spray'], 3000);
    await page.getByTestId(f.save).click();
    await reading(page);
    await expect(page.getByTestId(f.root).getByRole('button', { name: 'Ακύρωση' })).toBeDisabled({ timeout: 1000 });
    await page.getByTestId('history-back').click();
    await expect(page.getByTestId('today-loading')).toBeVisible({ timeout: 1000 });
    await expect(page.getByTestId('today-loading')).toHaveCount(0);
  });
}

test('(4) escape try: a correction still waiting never closes the correction opened on another spraying meanwhile', async ({ page }) => {
  await recorded(page, true, 2);
  await forms.correction.fill(page);
  await slow(page, ['job_harvest'], 1000);               // «Σήμερα» (behind Ιστορικό) reads it: the first save keeps waiting after its own card is redrawn
  await page.getByTestId('corr-save').click();
  await expect(page.getByTestId('spray-why')).toHaveCount(1);
  await page.getByTestId('spray').filter({ hasNot: page.getByTestId('spray-why') }).getByTestId('spray-correct-open').click();
  await page.getByTestId('corr-reason').fill('δεύτερη');
  await saveEnds(page);
  await expect(page.getByTestId('corr-reason')).toHaveValue('δεύτερη');
});

/** A save waits at most 1.5 s (dataSettled): 2.5 s on the page's clock later it has ended. Nothing on screen says so: the point is that nothing happens. */
const saveEnds = async (page: Page) => page.waitForFunction((t) => performance.now() - t > 2500, await page.evaluate(() => performance.now()));

test('(4) escape try: a waiting-period entry still waiting never closes the one opened on another spraying meanwhile', async ({ page }) => {
  await recorded(page, false, 2);
  await page.getByTestId('wait-open').first().click();
  await page.getByTestId('wait-phi').fill('7'); await page.getByTestId('wait-rei').fill('24'); await page.getByTestId('wait-reason').fill('από την ετικέτα');
  await slow(page, ['job_harvest'], 1000);
  await page.getByTestId('wait-save').click();
  await expect(page.getByTestId('spray-manual')).toHaveCount(1);
  await page.getByTestId('wait-open').click();
  await page.getByTestId('wait-reason').fill('δεύτερη');
  await saveEnds(page);
  await expect(page.getByTestId('wait-reason')).toHaveValue('δεύτερη');
});

test('(4) escape try: in the register, a correction still waiting never closes the one opened on another record meanwhile', async ({ page }) => {
  await recorded(page, true, 2);
  await page.getByTestId('history-back').click();
  await goTab(page, 'more');
  await page.getByTestId('open-register').click();
  const records = page.getByTestId('register-fillin-rec');
  await expect(records).toHaveCount(2);
  await records.first().locator('[data-code="missing_bbch_stage"]').getByTestId('register-fill-go').click();
  await page.getByTestId('corr-reason').fill('πρώτη');
  await slow(page, ['workers'], 1000);                   // the app shell reads it too: the first save keeps waiting after the register has redrawn the sprayings
  await page.getByTestId('corr-save').click();
  await expect(page.getByTestId('spray-correction')).toHaveCount(0);
  await records.last().locator('[data-code="missing_bbch_stage"]').getByTestId('register-fill-go').click();
  await page.getByTestId('corr-reason').fill('δεύτερη');
  await saveEnds(page);
  await expect(page.getByTestId('corr-reason')).toHaveValue('δεύτερη');
});
