import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { tapFirstCutRow } from './helpers/cut-list';

// hata-41: the shared DetailSheet did not give the focus back to the element that opened it when it closed (keyboard and screen-reader users were dropped on the page). Every way of closing
// (the ✕, the scrim, Escape, the browser's Back) now returns the focus to the opener; a sheet opened from a sheet returns step by step; an opener that is gone sends the focus to the page's heading
// or main region, never to <body>. The return never takes the focus from a box the user moved to (hata-36).
test.use({ viewport: { width: 375, height: 812 } });

// Holds every animation frame (like focus-no-steal.spec.ts) until the test releases them. It is added AFTER the fixed clock, whose own frame timer would otherwise replace it.
function holdFrames(): void {
  const w = window as unknown as { __q: FrameRequestCallback[]; __hold: boolean; __flush: () => void };
  w.__q = []; w.__hold = false;
  const real = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => { if (w.__hold) { w.__q.push(cb); return 0; } return real(cb); };
  w.__flush = () => { for (let i = 0; i < 40; i += 1) { const q = w.__q.splice(0); for (const cb of q) cb(performance.now()); } };      // 40 rounds: a waiting return that retries frame by frame reaches its end
}
const hold = (page: Page) => page.evaluate(() => { (window as unknown as { __hold: boolean }).__hold = true; });
const release = (page: Page) => page.evaluate(() => (window as unknown as { __flush: () => void }).__flush());

async function loadSeason(page: Page, withHeldFrames = false): Promise<void> {
  await fixClock(page);
  if (withHeldFrames) await page.addInitScript(holdFrames);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
}
const jobCard = (page: Page) => page.getByTestId('jobs-overdue').getByTestId('job-planned').first();
async function openJob(page: Page): Promise<void> {
  await jobCard(page).focus();
  await page.keyboard.press('Enter');          // a keyboard user opens the card
  await expect(page.getByTestId('sheet-job')).toBeVisible();
}
const closers: Record<string, (page: Page) => Promise<void>> = {
  'the ✕': (page) => page.getByTestId('sheet-close').click(),
  'the scrim': (page) => page.getByTestId('sheet-scrim').click({ position: { x: 5, y: 5 } }),
  Escape: (page) => page.keyboard.press('Escape'),
  'the browser Back': async (page) => { await page.goBack(); },
};

for (const [how, close] of Object.entries(closers)) {
  test(`a job card on Σήμερα gets the focus back after ${how}`, async ({ page }) => {
    await loadSeason(page);
    await openJob(page);
    await close(page);
    await expect(page.getByTestId('sheet-job')).toHaveCount(0);
    await expect(jobCard(page)).toBeFocused();
  });
}

test('a crop sheet → planting sheet: each close returns the focus one step (row, then Σήμερα card)', async ({ page }) => {
  await loadSeason(page);
  const cut = page.getByTestId('num-cut');   // rk-1 (4c-2): the planting rows are in «Λίστα κοπής»; the card's button is what Σήμερα opened
  await cut.focus();
  await page.keyboard.press('Enter');
  await page.getByTestId('sheet-cut').getByTestId('cut').first().focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('sheet-crop')).toBeVisible();
  const rows = page.getByTestId('sheet-crop').locator('button.ds-row');
  await rows.first().focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('planting')).toBeVisible();
  await page.keyboard.press('Escape');                                  // planting → crop sheet: the focus is back on the row that opened the planting
  await expect(page.getByTestId('sheet-crop')).toBeVisible();
  await expect(rows.first()).toBeFocused();
  await page.goBack();                                                  // crop sheet → Σήμερα: the card that opened the crop sheet
  await expect(page.getByTestId('sheet-crop')).toHaveCount(0);
  await expect(cut).toBeFocused();
});

test('a crop sheet planting row: ✕ then Back each return one step', async ({ page }) => {
  await loadSeason(page);
  const cut = page.getByTestId('num-cut');
  await tapFirstCutRow(page);
  const rows = page.getByTestId('sheet-crop').locator('button.ds-row');
  await rows.first().click();
  await expect(page.getByTestId('planting')).toBeVisible();
  await page.getByTestId('sheet-close').click();
  await expect(page.getByTestId('sheet-crop')).toBeVisible();
  await expect(rows.first()).toBeFocused();
  await page.getByTestId('sheet-close').click();
  await expect(page.getByTestId('sheet-crop')).toHaveCount(0);
  await expect(cut).toBeFocused();
});

test('the opener is gone: the focus goes to the page heading or main, never to <body>', async ({ page }) => {
  await loadSeason(page);
  await openJob(page);
  await page.evaluate(() => document.querySelector('[data-testid="jobs-overdue"]')?.remove());   // the card that opened the sheet leaves the page
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('sheet-job')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => { const a = document.activeElement; return !!a && a !== document.body && !!a.closest('main') && (a.tagName === 'MAIN' || /^H[1-6]$/.test(a.tagName)); })).toBe(true);
});

// hata-36 must stay fixed: the retry that waits for a re-drawn opener never takes the focus from a box the user moved to. The crop sheet has a box («target-crates»); with every animation frame held,
// the planting sheet is closed (the crop sheet comes back, its row is not drawn yet), the user taps the box, and the held frames are released.
test('a late focus-return frame does not take the focus from a box the user moved to', async ({ page }) => {
  await loadSeason(page, true);
  await tapFirstCutRow(page);
  await page.getByTestId('sheet-crop').locator('button.ds-row').first().click();
  await expect(page.getByTestId('planting')).toBeVisible();
  await hold(page);
  await page.getByTestId('sheet-close').click();
  await page.getByTestId('target-edit').click();
  const box = page.getByTestId('target-crates');
  await expect(box).toBeVisible();
  await box.fill('');
  await page.keyboard.type('1', { delay: 20 });
  await release(page);   // the held frames of the closed sheet fire now, while the user is typing
  await page.keyboard.type('2', { delay: 20 });
  await expect(box).toHaveValue('12');
  await expect(box).toBeFocused();
});

// The same rule on the path that WAITS: the opener that opened the sheet is gone, so the return keeps looking for it frame by frame (and would end on the page heading). A box the user moved to meanwhile is kept.
test('a waiting focus return gives up as soon as the user is in a box (the opener is gone)', async ({ page }) => {
  await loadSeason(page, true);
  await openJob(page);
  await hold(page);
  await page.evaluate(() => {
    document.querySelector('[data-testid="jobs-overdue"]')?.remove();
    const box = document.createElement('input'); box.dataset.testid = 'late-box'; document.querySelector('main')?.appendChild(box);
  });
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('sheet-job')).toHaveCount(0);
  const box = page.getByTestId('late-box');
  await box.focus();
  await release(page);   // every waiting frame fires now: the return runs to its end
  await page.keyboard.type('ab');
  await expect(box).toHaveValue('ab');
  await expect(box).toBeFocused();
});
