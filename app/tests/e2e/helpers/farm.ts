import { expect, type Page } from '@playwright/test';
import { goTab } from './tabs';
import { athensInput } from './clock';
import { settleHistory } from './sheet';

const tab = (page: Page, id: string) => goTab(page, id);
const inputs = (page: Page) => page.locator('main input.input');

/** A real farm with everything a spray needs: parcel, planting, product with a COMPLETE label (optionally signed), a lot of 4,5 kg and a worker. */
export async function setup(page: Page, signed: boolean) {
  const seen: string[] = [];                                                           // browser errors during setup, printed if the worker never shows
  page.on('pageerror', (e) => seen.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') seen.push(`console: ${m.text()}`); });
  await tab(page, 'parcels');
  await page.getByTestId('empty-state').locator('button').click();
  await inputs(page).nth(0).fill('Κάτω Κάμπος'); await inputs(page).nth(1).fill('0,5');
  await page.getByTestId('parcel-save').click();
  await expect(page.getByTestId('parcel-save')).toBeHidden();
  await settleHistory(page);                                                           // the saved form leaves with history.back(): later reloads and navigations must not meet it half done (hata-60)
  await tab(page, 'crops');
  await page.getByTestId('empty-state').locator('button').click();
  await page.getByRole('button', { name: 'Κάτω Κάμπος' }).click(); await page.getByRole('button', { name: 'Σπανάκι' }).click();
  await inputs(page).nth(0).fill('0,25');
  await page.getByTestId('planting-save').click();
  await expect(page.getByTestId('planting-save')).toBeHidden();
  await tab(page, 'stock');
  await page.getByTestId('empty-state').locator('button').click();
  await inputs(page).nth(0).fill('Kocide 2000');
  await page.getByRole('button', { name: 'Μυκητοκτόνο' }).click(); await page.getByRole('button', { name: 'Κιλά (kg)' }).click();
  await page.getByTestId('product-save').click();
  await page.getByTestId('labeluse-open').click();
  await page.getByTestId('labeluse-add').click();
  await page.getByRole('button', { name: 'Σπανάκι' }).click(); await page.getByRole('button', { name: 'Μία δόση' }).click();
  await page.getByRole('button', { name: 'ml/στρ.', exact: true }).click();
  await inputs(page).nth(0).fill('0,025'); await inputs(page).nth(1).fill('7'); await inputs(page).nth(2).fill('24'); await inputs(page).nth(3).fill('3');
  await page.getByTestId('labeluse-save').click();
  await expect(page.getByTestId('labeluse-save')).toBeHidden();      // the form has its own back button now (dt-4): wait until it has closed, or «Επιστροφή» below would hit the form, not the list
  if (signed) {
    await page.getByTestId('signoff-open').click();
    await page.locator('input.input').nth(0).fill('Test Agronomist');
    await page.getByTestId('signoff-save').click();
    // bakim-1213b: the save is async (a write, then the form leaves and the row is drawn signed). Wait for that end state before «Επιστροφή»: a Back tapped while the sheet is still being redrawn
    // can be lost, and the list (stock-open) then never appears (main f5493b6, harvest.spec.ts:82, WebKit).
    await expect(page.getByTestId('signoff-form')).toHaveCount(0);
    await expect(page.getByTestId('labeluse-status')).toContainText('Test Agronomist');
  }
  await page.getByRole('button', { name: 'Επιστροφή' }).click();
  await page.getByTestId('stock-open').click();
  await page.getByTestId('receive-open').click();
  await page.locator('input[type=date]').fill('2028-03-31'); await inputs(page).nth(2).fill('4,5');
  await page.getByTestId('receive-save').click();
  await expect(page.getByTestId('receive-save')).toBeHidden();
  await tab(page, 'more');
  await page.getByTestId('open-workers').click();
  await page.getByTestId('worker-name').fill('Γιώργος');
  await page.getByTestId('worker-add').click();
  // saved before we leave. If it never shows, print what the screen says (CI cannot upload the page snapshot to us) so the next red run names the cause instead of a timeout.
  try { await expect(page.getByTestId('worker').filter({ hasText: 'Γιώργος' })).toBeVisible(); }
  catch (e) { console.log('DIAG worker-add:', JSON.stringify({ input: await page.getByTestId('worker-name').inputValue().catch(() => null), alerts: await page.getByRole('alert').allInnerTexts().catch(() => null), main: (await page.locator('main').innerText().catch(() => '')).slice(0, 400), url: page.url(), seen: seen.slice(0, 8) })); throw e; }
  await tab(page, 'today');
}

/** ev-40: the lot of the product is chosen by a tap (the form never chooses it, not even when there is only one). */
export async function pickLot(page: Page): Promise<void> {
  const lot = page.locator('h2:has-text("Παρτίδα") ~ .seg').first().getByRole('button').first();
  if ((await lot.getAttribute('aria-pressed')) !== 'true') await lot.click();
}

export async function spray(page: Page) {
  await page.getByTestId('spray-open').click();
  await page.getByRole('button', { name: 'Σπανάκι · Κάτω Κάμπος' }).click();
  await page.getByRole('button', { name: 'Kocide 2000' }).click();
  await page.getByRole('button', { name: 'Γιώργος' }).click();
  await fillStart(page);
  await expect(page.getByTestId('spray-dose')).toHaveValue('');           // nothing is filled in for the owner
  if (/Υπογραφή γεωπόνου:/.test(await page.getByTestId('spray-label').innerText())) await page.getByTestId('spray-dose-same').click();   // signed: «Ίδια με την ετικέτα» copies the label's own single dose and unit
  else {                                                                                // hata-53: an unsigned label offers no copy button; the same dose and unit are typed by hand
    await expect(page.getByTestId('spray-dose-same')).toHaveCount(0);
    await page.getByTestId('spray-dose').fill('0,025');
    await page.getByTestId('spray-units').getByRole('button', { name: 'ml/στρ.', exact: true }).click();
  }
  await expect(page.getByTestId('spray-dose')).toHaveValue('0,025');
  await page.locator('.seg button[aria-pressed="true"]', { hasText: 'ml/στρ.' }).waitFor();
  await pickLot(page);                                                                   // ev-40: the lot is never preselected, the person taps it
  await page.getByTestId('spray-qty').fill('0,25');
}


/** The records of the past live on «Ιστορικό»: open it unless it is already open. */
export async function openHistory(page: Page): Promise<void> {
  if (await page.getByTestId('history').isVisible()) return;
  if (!(await page.getByTestId('history-open').isVisible())) await tab(page, 'today');      // after a reload the app returns to the tab it was on (T7)
  await page.getByTestId('history-open').click();
}

/** Back from «Ιστορικό» to Σήμερα (the cut counters live there). */
export async function closeHistory(page: Page): Promise<void> {
  if (await page.getByTestId('history').isVisible()) await page.getByTestId('history-back').click();
}


/** The start of a spraying is required and never pre-filled: type «one hour ago» (Athens clock), or the given local time «YYYY-MM-DDTHH:mm». */
export async function fillStart(page: Page, local?: string): Promise<void> {
  const value = local ?? await athensInput(page, -3_600_000);
  await page.getByTestId('spray-start').fill(value);
}
