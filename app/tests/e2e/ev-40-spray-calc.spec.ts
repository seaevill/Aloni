import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { fillStart, pickLot, setup } from './helpers/farm';
import { boxAtRest } from './helpers/settle';

// ev-40 (2/2): the «hint total» (area × the dose the person typed) can be copied into «Ποσότητα από την παρτίδα» with ONE tap. It never fires by itself, never touches the dose, never rounds,
// shows only when dose, area and lot are known and the dose unit is the lot's own unit. The real farm: 0,25 στρ. of spinach, a product in kg.
test.use({ viewport: { width: 375, height: 700 } });

const calc = (page: Page) => page.getByTestId('spray-qty-calc');
const unitBtn = (page: Page, name: string) => page.getByTestId('spray-units').getByRole('button', { name, exact: true });

async function openForm(page: Page): Promise<void> {
  await iphone(page);
  await setup(page, true);
  await page.getByTestId('spray-open').click();
  await page.getByRole('button', { name: 'Σπανάκι · Κάτω Κάμπος' }).click();
  await page.getByRole('button', { name: 'Kocide 2000' }).click();
  await page.getByRole('button', { name: 'Γιώργος' }).click();
  await fillStart(page);
}

test('dose, area and lot known: one tap copies the shown total into the quantity box, digit for digit; the dose does not change', async ({ page }) => {
  await openForm(page);
  await page.getByTestId('spray-dose').fill('4,64');
  await unitBtn(page, 'kg/στρ.').click();
  await expect(page.getByTestId('spray-total-hint')).toContainText('= 1,16 kg');
  await expect(calc(page), 'no lot picked: no quantity box, no button').toHaveCount(0);
  await pickLot(page);
  await expect(calc(page)).toBeVisible();
  await expect(calc(page)).toHaveText('1,16 kg');
  await expect(page.getByTestId('spray-qty'), 'nothing is filled in until the person taps').toHaveValue('');
  await calc(page).click();
  await expect(page.getByTestId('spray-qty')).toHaveValue('1,16');
  await expect(page.getByTestId('spray-dose')).toHaveValue('4,64');                                  // the dose box is untouched
  await expect(page.locator('.seg button[aria-pressed="true"]', { hasText: 'kg/στρ.' })).toHaveCount(1);
  const box = await boxAtRest(calc(page));
  expect(box.height, 'a real tap target').toBeGreaterThanOrEqual(44);
});

test('the button\'s accessible description is the «Ένδειξη» line (area × dose = total), and axe is clean', async ({ page }) => {
  await openForm(page);
  await page.getByTestId('spray-dose').fill('4,64');
  await unitBtn(page, 'kg/στρ.').click();
  await pickLot(page);
  await expect(calc(page)).toHaveAttribute('aria-describedby', 'spray-total-hint');
  await expect(calc(page)).toHaveAccessibleDescription(/Ένδειξη: 0,25 στρ\. × 4,64 kg = 1,16 kg/);
  const { default: AxeBuilder } = await import('@axe-core/playwright');
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
});

test('an area that is not known: neither the hint nor the button is shown, whatever dose, unit and lot are picked', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await page.evaluate(() => new Promise<void>((ok, bad) => {      // a planting row with no area (the form always asks for one, so only data can lack it)
    const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
    o.onsuccess = () => {
      const tx = o.result.transaction(['plantings'], 'readwrite');
      const st = tx.objectStore('plantings'); const all = st.getAll();
      tx.oncomplete = () => ok();
      all.onsuccess = () => { for (const p of all.result as Array<Record<string, unknown>>) { delete p.area_str; st.put(p); } };
    };
  }));
  await page.reload();
  await page.getByTestId('spray-open').click();
  await page.getByRole('button', { name: /^Σπανάκι · Κάτω Κάμπος/ }).click();
  await page.getByRole('button', { name: 'Kocide 2000' }).click();
  await page.getByTestId('spray-dose').fill('4,64');
  await unitBtn(page, 'kg/στρ.').click();
  await pickLot(page);
  await expect(page.getByTestId('spray-qty'), 'the lot is picked').toBeVisible();
  await expect(page.getByTestId('spray-total-hint')).toHaveCount(0);
  await expect(calc(page)).toHaveCount(0);
});

test('the copied number is never rounded: 0,25 στρ. × 0,333 = 0,08325', async ({ page }) => {
  await openForm(page);
  await page.getByTestId('spray-dose').fill('0,333');
  await unitBtn(page, 'kg/στρ.').click();
  await pickLot(page);
  await expect(calc(page)).toHaveText('0,08325 kg');
  await calc(page).click();
  await expect(page.getByTestId('spray-qty')).toHaveValue('0,08325');
});

test('no button when something is unknown: no dose, an unreadable dose, no unit, a unit that is not the lot\'s unit, «Δεν ξέρω» ticked', async ({ page }) => {
  await openForm(page);
  await pickLot(page);
  await expect(calc(page), 'no dose, no unit').toHaveCount(0);
  await unitBtn(page, 'kg/στρ.').click();
  await expect(calc(page), 'a unit but no dose').toHaveCount(0);
  await page.getByTestId('spray-dose').fill('abc');
  await expect(calc(page), 'an unreadable dose').toHaveCount(0);
  await page.getByTestId('spray-dose').fill('4,64');
  await expect(calc(page)).toBeVisible();
  await unitBtn(page, 'ml/στρ.').click();
  await expect(page.getByTestId('spray-total-hint'), 'the hint itself is still there').toBeVisible();
  await expect(calc(page), 'ml is not the lot\'s kg: nothing is converted for the person').toHaveCount(0);
  await unitBtn(page, 'kg/στρ.').click();
  await expect(calc(page)).toBeVisible();
  await page.getByTestId('spray-qty-unknown').check();
  await expect(calc(page), 'quantity marked unknown').toHaveCount(0);
});
