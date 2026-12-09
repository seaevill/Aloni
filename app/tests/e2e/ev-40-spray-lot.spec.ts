import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';
import { setup } from './helpers/farm';

// ev-40 (1/2): the spraying form. The lot is never chosen for the person, «Δεν ξέρω» is a real tap target, and the product list is ordered (signed label for the chosen crop first, fertilisers apart).
// Nothing else moves: the dose text, the unit, the label gates and the waiting periods are proved by spray.spec, labeluse.spec, hata-53 and no-choosing.
test.use({ viewport: { width: 375, height: 700 } });

async function openSpray(page: Page): Promise<void> {
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.getByTestId('spray-open').click();
  await expect(page.getByTestId('spray-save')).toBeVisible();
}

const lotButtons = (page: Page) => page.locator('h2:has-text("Παρτίδα") ~ .seg').first().getByRole('button');   // the lot tiles, under their own heading
const productNames = (page: Page) => page.locator('[role="group"][aria-label="Προϊόν"]').getByRole('button').allInnerTexts();

test('a product with exactly one lot opens with NO lot selected, and no quantity box is shown until the person taps the lot', async ({ page }) => {
  await openSpray(page);
  await page.getByTestId('spray-planting').filter({ hasText: 'Σπανάκι' }).first().click();
  await page.getByRole('button', { name: /^Υδροξείδιο του χαλκού/ }).click();      // the Demo has exactly one lot for it, not expired
  const lots = lotButtons(page);
  await expect(lots).toHaveCount(1);
  await expect(lots.first()).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId('spray-qty')).toHaveCount(0);
  await expect(page.getByTestId('spray-qty-unknown')).toHaveCount(0);
  await lots.first().click();                                                    // a tap by the person selects it, as before
  await expect(lots.first()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('spray-qty')).toBeVisible();
  await lots.first().click();                                                    // and a second tap clears it: the lot stays optional
  await expect(lots.first()).toHaveAttribute('aria-pressed', 'false');
});

test('«Δεν ξέρω» is a tap target of at least 44 px (the whole line)', async ({ page }) => {
  await openSpray(page);
  await page.getByTestId('spray-planting').filter({ hasText: 'Σπανάκι' }).first().click();
  await page.getByRole('button', { name: /^Υδροξείδιο του χαλκού/ }).click();
  const lot = lotButtons(page).first();
  if ((await lot.getAttribute('aria-pressed')) !== 'true') await lot.click();      // the person picks the lot (on the old form it was already picked: the check below is about the box, not the lot)
  const line = page.locator('label.field.check').filter({ has: page.getByTestId('spray-qty-unknown') });
  const box = (await line.boundingBox())!;
  const tick = (await page.getByTestId('spray-qty-unknown').boundingBox())!;      // the box itself (13 px before ev-40)
  expect(tick.width, 'the box, wide').toBeGreaterThanOrEqual(44);
  expect(tick.height, 'the box, high').toBeGreaterThanOrEqual(44);
  expect(box.height, 'the tap line').toBeGreaterThanOrEqual(44);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height - 3);          // a tap low on the line toggles the box
  await expect(page.getByTestId('spray-qty-unknown')).toBeChecked();
});

test('products: signed label for the chosen crop first, the fertilisers in their own group, nothing selected and nothing lost', async ({ page }) => {
  await openSpray(page);
  const group = page.locator('[role="group"][aria-label="Προϊόν"]');
  const before = await group.getByRole('button').allInnerTexts();
  expect(before.length).toBeGreaterThanOrEqual(17);
  await expect(group.locator('[aria-pressed="true"]')).toHaveCount(0);
  await expect(page.getByTestId('spray-products-fert')).toHaveText('Λίπασμα');
  await page.getByTestId('spray-planting').filter({ hasText: 'Σπανάκι' }).first().click();
  const names = await group.getByRole('button').allInnerTexts();
  expect([...names].sort(), 'the same products, none gone').toEqual([...before].sort());
  await expect(group.locator('[aria-pressed="true"]'), 'no product is chosen for the person').toHaveCount(0);
  const at = (frag: string) => names.findIndex((n) => n.includes(frag));
  // spinach: signed in the Demo = Αζοξυστροβίνη, Σπινοσάντ, Ακεταμιπρίδη; unsigned (Μανδιπροπαμίδη) or with no spinach label (Προπυζαμίδη, Διφενοκοναζόλη, Κυκλοξυδίμ) come after them
  for (const signed of ['Αζοξυστροβίνη', 'Σπινοσάντ', 'Ακεταμιπρίδη']) for (const other of ['Μανδιπροπαμίδη', 'Προπυζαμίδη', 'Διφενοκοναζόλη', 'Κυκλοξυδίμ']) expect(at(signed), `${signed} before ${other}`).toBeLessThan(at(other));
  // the fertilisers (urea, calcium nitrate, potassium nitrate) are the last three, under their own heading
  const fert = group.locator('h3 + .seg button');
  expect(await fert.allInnerTexts()).toEqual(names.slice(-3));
  for (const f of ['Νιτρική ασβεστούχος', 'Ουρία', 'Νιτρικό κάλιο']) expect(at(f), f).toBeGreaterThanOrEqual(names.length - 3);
});

test('the Demo\'s products, lots and labels never reach the real farm\'s form', async ({ page }) => {
  await iphone(page);
  await setup(page, true);                                                       // a real farm: one product (Kocide 2000), its lot, a signed label
  await openSettings(page);
  await loadDemoAndSettle(page);
  await openSettings(page);
  await page.getByRole('button', { name: 'Διαγραφή επίδειξης' }).click();
  await expect(page.getByTestId('toast')).toBeVisible();
  await goTab(page, 'today');
  await expect(page.getByTestId('demo-banner')).toHaveCount(0);
  await page.getByTestId('spray-open').click();
  await page.getByRole('button', { name: 'Σπανάκι · Κάτω Κάμπος' }).click();
  expect(await productNames(page)).toEqual(['Kocide 2000']);                      // no Demo product, not even a fertiliser
  await expect(page.getByTestId('spray-products-fert')).toHaveCount(0);
  await page.getByRole('button', { name: 'Kocide 2000' }).click();
  await expect(lotButtons(page)).toHaveCount(1);                    // the real lot only
  await expect(lotButtons(page)).toHaveAttribute('aria-pressed', 'false');
});
