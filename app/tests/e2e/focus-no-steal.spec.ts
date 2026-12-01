import { expect, test, type Page } from '@playwright/test';
import { goTab } from './helpers/tabs';
import { iphone } from './helpers/iphone';

// hata-36: a screen that closes schedules a requestAnimationFrame that returns the focus to the row that opened it (BackBar). On a loaded runner (or a slow phone) that frame can fire AFTER the next
// screen is open and the user is already typing: it moved the focus to a button (here «Αποθήκευση»), so the next keys were lost (labeluse: box empty; spray: the old PHI was saved).
// The test HOLDS every animation frame, opens the label edit form, types one digit, releases the held frames, and types a second digit: both must land in the same box and be saved.
async function addProduct(page: Page) {
  await goTab(page, 'stock');
  await page.getByTestId('empty-state').locator('button').click();
  await page.locator('input.input').nth(0).fill('Kocide 2000');
  await page.getByRole('button', { name: 'Μυκητοκτόνο' }).click();
  await page.getByRole('button', { name: 'Κιλά (kg)' }).click();
  await page.getByTestId('product-save').click();
  await expect(page.getByTestId('toast')).toContainText('αποθηκεύτηκε');
}
const inputs = (page: Page) => page.locator('main input.input');

test('a late focus-return frame of a closed screen does not take the focus from the box being typed in', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __q: FrameRequestCallback[]; __hold: boolean; __flush: () => void };
    w.__q = []; w.__hold = false;
    const real = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => { if (w.__hold) { w.__q.push(cb); return 0; } return real(cb); };
    w.__flush = () => { const q = w.__q.splice(0); for (const cb of q) cb(performance.now()); };
  });
  await iphone(page);
  await addProduct(page);
  await page.getByTestId('labeluse-open').click();
  await page.getByTestId('labeluse-add').click();
  await page.getByRole('button', { name: 'Σπανάκι' }).click();
  await page.getByRole('button', { name: 'Μία δόση' }).click();
  await page.getByRole('button', { name: 'ml/στρ.', exact: true }).click();
  await inputs(page).nth(0).fill('0,025');
  await inputs(page).nth(1).fill('7');
  await inputs(page).nth(2).fill('24');
  await page.evaluate(() => { (window as unknown as { __hold: boolean }).__hold = true; });
  await page.getByTestId('labeluse-save').click();
  const card = page.getByTestId('labeluse');
  await expect(card.getByTestId('labeluse-status')).toContainText('ΑΠΟΚΛΕΙΣΜΕΝΟ');
  await card.getByRole('button', { name: 'Επεξεργασία' }).click();
  await expect(inputs(page).nth(0)).toHaveValue('0,025');
  await inputs(page).nth(3).click();
  await page.keyboard.type('1', { delay: 20 });
  await page.evaluate(() => (window as unknown as { __flush: () => void }).__flush());   // the held frames of the closed screens fire now, in the middle of typing
  await page.keyboard.type('2', { delay: 20 });
  await expect(inputs(page).nth(3)).toHaveValue('12');
  await expect(inputs(page).nth(3)).toBeFocused();
  await page.getByTestId('labeluse-save').click();
  await expect(card.getByTestId('labeluse-status')).toHaveText('Χωρίς υπογραφή γεωπόνου');
  await expect(card).toContainText('Μέγιστες εφαρμογές: 12');   // the typed value is what was saved
});

test('closing a screen still returns the focus to the row that opened it', async ({ page }) => {
  await iphone(page);
  await addProduct(page);
  await page.getByTestId('labeluse-open').click();
  await page.getByTestId('labeluse-add').click();
  await page.getByRole('button', { name: 'Επιστροφή' }).click();
  await expect(page.getByTestId('labeluse-add')).toBeFocused();
});
