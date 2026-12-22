import { expect, test, type Page } from '@playwright/test';
import { setup, spray } from './helpers/farm';
import { iphone } from './helpers/iphone';

// hata-167: right after a spraying was saved, Σήμερα was drawn once from the rows it had BEFORE the spraying: the sprayed planting «ελεύθερη», counted, with its «Κοπή» button and no re-entry line (the form closed
// without waiting for the screen to re-read; harvest save has waited since hata-110). From the moment the form is gone, no picture of the screen may offer the sprayed planting as free, not even for one frame.
// The reads of the sprays and their links to plantings answer late (a slow phone, as today-holds-first-frame), so the stale picture is wide enough to be caught every time; a MutationObserver sees each commit.

type Seen = { free: number; go: number; word: boolean };

/** Arms the recorder on the open form, then slows the reads (index reads only: the save's own writes are not touched). */
async function arm(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as unknown as { __seen: Seen[] }; w.__seen = [];
    new MutationObserver(() => {
      if (document.querySelector('[data-testid="spray-save"]') || !document.querySelector('[data-testid="spray-open"]')) return;   // only Σήμερα, after the form
      w.__seen.push({ free: document.querySelectorAll('[data-testid="cut"][data-state="free"]').length, go: document.querySelectorAll('.cut-go').length, word: /ελεύθερη/i.test(document.querySelector('main')?.textContent ?? '') });
    }).observe(document, { subtree: true, childList: true, characterData: true, attributes: true });
    const own = Object.getOwnPropertyDescriptor(IDBRequest.prototype, 'onsuccess')!;
    Object.defineProperty(IDBRequest.prototype, 'onsuccess', { configurable: true, get() { return own.get!.call(this); }, set(h: ((this: IDBRequest, ev: Event) => unknown) | null) {
      const src = this.source as unknown; const store = src instanceof IDBIndex ? src.objectStore.name : '';
      own.set!.call(this, typeof h === 'function' && (store === 'job_spray' || store === 'job_plantings') ? function (this: IDBRequest, ev: Event) { setTimeout(() => h.call(this, ev), 500); } : h);
    } });
  });
}
const seen = (page: Page) => page.evaluate(() => (window as unknown as { __seen: Seen[] }).__seen);
const neverFree = async (page: Page): Promise<void> => {
  const all = await seen(page);
  expect(all.length, 'Σήμερα was drawn after the form').toBeGreaterThan(0);
  expect(all.filter((s) => s.free > 0 || s.go > 0 || s.word), 'pictures of Σήμερα that offered the sprayed planting as free').toEqual([]);
};

async function openFilled(page: Page, signed: boolean): Promise<void> {
  await iphone(page);
  await setup(page, signed);
  await expect(page.locator('[data-testid="cut"][data-state="free"]'), 'before the spraying the planting IS free').toHaveCount(1);
  await spray(page);
}

for (const signed of [true, false]) {
  test(`after a spraying is saved (${signed ? 'signed' : 'unsigned'} label) Σήμερα never shows the planting as free`, async ({ page }) => {
    await openFilled(page, signed);
    await arm(page);
    await page.getByTestId('spray-save').click();
    await expect(page.getByTestId('spray-saved')).toBeVisible();
    await expect(page.locator(`[data-testid="cut"][data-state="${signed ? 'from' : 'unknown'}"]`)).toHaveCount(1);
    await neverFree(page);
  });
}

test('escape try: «+ another product» and then leaving the form at once also never shows the planting as free', async ({ page }) => {
  await openFilled(page, true);
  await arm(page);
  await page.getByTestId('spray-save-mix').click();
  await expect(page.getByTestId('spray-mix-note')).toBeVisible();
  await page.getByTestId('spray-back').click();
  await expect(page.locator('[data-testid="cut"][data-state="from"]')).toHaveCount(1);
  await neverFree(page);
});

test('escape try: the harvest form opened right after the spraying reads again and refuses the sprayed planting', async ({ page }) => {
  await openFilled(page, true);
  await arm(page);
  await page.getByTestId('spray-save').click();
  await page.getByTestId('harvest-open').click();
  const chip = page.getByTestId('harvest-chip').filter({ hasText: 'Σπανάκι' });
  await chip.click();
  await expect(chip).toContainText('έως');
  await expect(page.getByTestId('harvest-save')).toBeDisabled();
});
