import { expect, test, type Page } from '@playwright/test';
import { setup, spray } from './helpers/farm';
import { iphone } from './helpers/iphone';
import { openCutList, tapFirstCutRow } from './helpers/cut-list';

// The waiting ring: a RUNNING wait (signed label) shows days left and percent elapsed; an UNKNOWN wait (unsigned label) shows no ring and says why; both open the «Αναμονή» sheet from the cut card.
test.use({ viewport: { width: 375, height: 812 } });

test('signed label: the cut card has a small ring; its sheet shows the big ring, the dates, the source and the official-label note; no dose advice anywhere', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await page.locator('nav.tabs [data-tab="today"]').click();
  await spray(page);
  await page.getByTestId('spray-save').click();
  await page.locator('nav.tabs [data-tab="today"]').click();
  const card = (await openCutList(page)).getByTestId('cut').first();
  await expect(card).toHaveAttribute('data-state', 'from');
  if (process.env.SHOTS) await page.screenshot({ path: '../docs/design/compare/sprint/cc-wait-card.png' });
  const small = card.getByTestId('wait-ring');
  await expect(small).toBeVisible();
  const days = Number(await small.getAttribute('data-days'));
  expect(days).toBeGreaterThan(0);                                                       // the signed label has a real waiting period
  expect(Number(await small.getAttribute('data-percent'))).toBeGreaterThanOrEqual(0);
  await card.click();
  const sheet = page.getByTestId('sheet-wait');
  await expect(sheet).toBeVisible();
  const big = sheet.getByTestId('wait-ring');
  await expect(big).toHaveAttribute('data-size', 'lg');
  expect(Number(await big.getAttribute('data-days'))).toBe(days);                       // the card and the sheet say the same
  expect(await big.locator('svg').evaluate((e) => e.getBoundingClientRect().width)).toBe(160);
  expect(await big.locator('.ds-ring-days').evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBe(34);   // BigNum size (display step 34, dv-4; was 44)
  await expect(big.locator('.ds-ring-pct')).toContainText('%');
  if (process.env.SHOTS) await page.screenshot({ path: '../docs/design/compare/sprint/cc-wait-sheet.png' });
  expect(await big.locator('.ds-ring-fill').evaluate((e) => getComputedStyle(e).stroke)).toBe('rgb(11, 53, 37)');    // forest
  expect(await big.locator('.ds-ring-track').evaluate((e) => getComputedStyle(e).stroke)).toBe('rgb(234, 248, 196)');  // lime-soft
  await expect(sheet.locator('.ds-chip')).toContainText('Κοπή από');
  await expect(sheet).toContainText('Τελευταίος ψεκασμός');
  await expect(sheet).toContainText('ετικέτα προϊόντος (υπογεγραμμένη)');
  await expect(sheet).toContainText('δεν κονταίνει ποτέ μια αναμονή');
  const body = await sheet.innerText();
  expect(body).not.toMatch(/ασφαλ|safe/i);                                              // never «safe»
  expect(body).not.toMatch(/ml\/στρ|δόση/i);                                             // no dose written by the app
  await sheet.getByRole('button', { name: 'Σελίδα καλλιέργειας' }).click();
  await expect(page.getByTestId('sheet-crop')).toBeVisible();
});

test('unsigned label: no ring anywhere; the sheet says why the wait is unknown and that it does not count as free', async ({ page }) => {
  await iphone(page);
  await setup(page, false);
  await spray(page);
  await page.getByTestId('spray-save').click();
  await page.locator('nav.tabs [data-tab="today"]').click();
  const card = (await openCutList(page)).getByTestId('cut').first();
  await expect(card).toHaveAttribute('data-state', 'unknown');
  await expect(card.getByTestId('wait-ring')).toHaveCount(0);
  await card.click();
  const sheet = page.getByTestId('sheet-wait');
  await expect(sheet.getByTestId('wait-ring')).toHaveCount(0);
  await expect(sheet.locator('.ds-chip')).toContainText('άγνωστη');
  await expect(sheet.getByTestId('sheet-why')).toContainText('δεν μετράει ως ελεύθερο');
});

test('a card that is free to cut opens its crop, not the wait sheet; the wait sheet address survives a reload', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await page.locator('nav.tabs [data-tab="today"]').click();
  await tapFirstCutRow(page);
  await expect(page.getByTestId('sheet-crop')).toBeVisible();
  await page.getByTestId('sheet-close').click();
  await spray(page);
  await page.getByTestId('spray-save').click();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await tapFirstCutRow(page);
  await expect(page.getByTestId('sheet-wait')).toBeVisible();
  await expect.poll(() => page.evaluate(() => location.hash)).toContain('/sheet/wait/');
  await page.reload();
  await expect(page.getByTestId('sheet-wait')).toBeVisible();
});

// ev-41: the sheet names the product behind an unknown wait (by the name in the farm's data), says what is missing, never says «δαχτυλίδι», and opens that product's label page; Back returns to the sheet.
test('unknown wait names the product and its cause, and the button opens the product label page; Back returns to the sheet', async ({ page }) => {
  await iphone(page);
  await setup(page, false);
  await spray(page);
  await page.getByTestId('spray-save').click();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await tapFirstCutRow(page);
  const sheet = page.getByTestId('sheet-wait');
  await expect(sheet).toBeVisible();
  if (process.env.SHOTS) {                                                              // SHOTS=before / after: the toast gone, the sheet scrolled to its last row
    await expect(page.getByTestId('toast')).toHaveCount(0, { timeout: 15000 });
    await sheet.locator('.ds-row').last().scrollIntoViewIfNeeded();
    await page.screenshot({ path: `../docs/design/v2/shots/ev-41-${process.env.SHOTS}.png` });
  }
  const cause = sheet.getByTestId('sheet-cause');
  await expect(cause).toHaveCount(1);
  await expect(cause).toContainText('Kocide 2000');
  await expect(cause).toContainText('δεν είναι υπογεγραμμένη');                       // the label is complete but unsigned: said as it is
  expect(await sheet.innerText()).not.toMatch(/δαχτυλίδι/);
  await sheet.getByTestId('wait-product-open').click();
  await expect(page.getByTestId('product-source')).toBeVisible();
  await expect(page.getByTestId('product-source')).toContainText('Kocide 2000');
  await page.waitForFunction(() => location.hash.includes('/sheet/product/'));
  await page.goBack();
  await expect(page.getByTestId('sheet-wait')).toBeVisible();
  await page.getByTestId('wait-product-open').click();                                  // the sheet's own close returns there too
  await page.getByTestId('product-source').getByTestId('sheet-close').click();
  await expect(page.getByTestId('sheet-wait')).toBeVisible();
});

// hata-104: the general «Τέλος αναμονής» line is neutral («άγνωστο»); the reason lives only in the per-product line. A label edited after it was signed says so with the words the labels screen already uses.
async function openWaitSheet(page: Page, signed: boolean, shot: string) {
  await iphone(page);
  await setup(page, signed);
  await spray(page);
  await page.getByTestId('spray-save').click();
  if (signed) {                                                                       // edit the signed label AFTER signing (a changed value, the signature untouched): state «changed»
    await page.evaluate(() => new Promise<void>((done, fail) => {
      const r = indexedDB.open('aloni');
      r.onerror = () => fail(r.error);
      r.onsuccess = () => { const tx = r.result.transaction('label_uses', 'readwrite'); const s = tx.objectStore('label_uses'); const all = s.getAll();
        all.onsuccess = () => { for (const row of all.result) s.put({ ...row, phi_days: String(Number(row.phi_days) + 3) }); };
        tx.oncomplete = () => { r.result.close(); done(); }; };
    }));
    await page.reload();
  }
  await page.locator('nav.tabs [data-tab="today"]').click();
  await tapFirstCutRow(page);
  const sheet = page.getByTestId('sheet-wait');
  await expect(sheet).toBeVisible();
  if (process.env.SHOTS) {
    await expect(page.getByTestId('toast')).toHaveCount(0, { timeout: 15000 });
    await sheet.locator('.ds-row').last().scrollIntoViewIfNeeded();
    await page.screenshot({ path: `../docs/design/v2/shots/hata-104-${shot}-${process.env.SHOTS}.png` });
  }
  return sheet;
}

test('hata-104: unsigned label: the general line says only «άγνωστο»; the reason is in the product line', async ({ page }) => {
  const sheet = await openWaitSheet(page, false, 'unsigned');
  await expect(sheet.getByTestId('sheet-cause')).toContainText('δεν είναι υπογεγραμμένη');
  const body = await sheet.innerText();
  expect(body).toMatch(/Τέλος αναμονής\s*\n?\s*άγνωστο\s*(\n|$)/);
  expect(body).not.toContain('άγνωστο: λείπει ετικέτα');
});

test('hata-104: a signed label edited after signing: its own reason line, the general line stays neutral', async ({ page }) => {
  const sheet = await openWaitSheet(page, true, 'changed');
  await expect(sheet.getByTestId('sheet-cause')).toHaveCount(1);
  await expect(sheet.getByTestId('sheet-cause')).toContainText('Kocide 2000');
  await expect(sheet.getByTestId('sheet-cause')).toContainText('άλλαξε μετά την υπογραφή');
  await expect(sheet.getByTestId('sheet-cause')).not.toContainText('δεν είναι υπογεγραμμένη');
  const body = await sheet.innerText();
  expect(body).not.toContain('λείπει ετικέτα');
  expect(body).not.toMatch(/ασφαλ|safe/i);
});
