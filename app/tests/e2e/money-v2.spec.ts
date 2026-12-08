import { expect, test, type Page } from '@playwright/test';
import { openCustomers } from './helpers/tabs';

test.use({ viewport: { width: 375, height: 812 } });

// dv-27 (1/2), Ταμείο on the v2 components: ONE primary button per view (main, form, entry sheet with and without «unpaid»), the info note is a calm note (never error colours), amounts keep the dt-3 form.
async function primaries(page: Page, root: string): Promise<string[]> {
  return page.evaluate((sel) => {
    const scope = document.querySelector(sel) ?? document;
    return [...scope.querySelectorAll<HTMLElement>('.btn')]
      .filter((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0; })
      .filter((b) => !b.classList.contains('secondary') && !b.classList.contains('quiet') && !b.classList.contains('danger') && !b.hasAttribute('disabled'))
      .map((b) => (b.getAttribute('data-testid') ?? '') + ' ' + (b.textContent ?? '').trim());
  }, root);
}

test('Ταμείο: one primary button in every view, a calm info note, dt-3 amounts', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-16T10:00:00Z'));
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openCustomers(page);
  await page.getByTestId('customer-add').click();
  await page.getByTestId('customer-name').fill('Μαρία Παπά');
  await page.getByTestId('customer-save').click();
  await page.getByTestId('customers-back').click();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-money').click();
  await expect(page.getByTestId('money-total')).toBeVisible();

  expect(await primaries(page, '[data-testid="money"]')).toHaveLength(1);                 // main view: «+ Έσοδο» only

  const note = page.getByTestId('money-notbooks');                                          // an info note, not an error box
  const look = await note.evaluate((el) => { const cs = getComputedStyle(el); return { border: cs.borderTopWidth, bg: cs.backgroundColor, color: cs.color }; });
  expect(look.border).toBe('0px');
  expect(look.bg).toBe('rgba(0, 0, 0, 0)');
  expect(look.color).toBe(await page.getByTestId('money-local').evaluate((el) => getComputedStyle(el).color));   // the same quiet text colour as the other note on the page
  await expect(page.getByTestId('money-total').locator('.ds-bignum-value')).toHaveText('292,60 €');

  await page.getByTestId('money-add-in').click();                                          // form
  await page.getByTestId('money-amount').fill('1234,5');
  await page.getByTestId('money-cat-sale').click();
  await page.getByTestId('money-customer').filter({ hasText: 'Μαρία Παπά' }).click();
  await page.getByTestId('money-owed-toggle').click();
  expect(await primaries(page, '[data-testid="money-form"]')).toHaveLength(1);              // «Αποθήκευση» only
  await page.getByTestId('money-save').click();
  await expect(page.getByTestId('money-total').locator('.ds-bignum-value')).toHaveText('1.527,10 €');   // 292,60 + 1.234,50, grouped

  await page.getByTestId('money-entry').filter({ hasText: '1.234,50' }).click();           // sheet of an unpaid sale: «Πληρώθηκε» is THE primary
  await expect(page.getByTestId('money-settle')).toBeVisible();
  expect(await primaries(page, '[data-testid="money-sheet"]')).toEqual(['money-settle Πληρώθηκε']);
  await page.getByTestId('sheet-close').first().click();
  await page.getByTestId('money-entry').filter({ hasText: '480,00' }).click();             // a paid entry: «Διόρθωση» is THE primary
  expect(await primaries(page, '[data-testid="money-sheet"]')).toHaveLength(1);
});
