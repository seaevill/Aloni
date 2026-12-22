import { expect, test, type Page } from '@playwright/test';
import { goTab, openSettings, openWorkerView } from './helpers/tabs';
import { iphone } from './helpers/iphone';
import { fixClock } from './helpers/clock';
import { openCutList } from './helpers/cut-list';

// dt-6: one icon, one meaning (design council findings 56, 57, 58, 65, 67), Demo farm, 375 px.
test.use({ viewport: { width: 375, height: 812 } });
async function demo(page: Page): Promise<void> {
  await fixClock(page);   // dv-10: after 12:00 in Athens the loads line is about tomorrow
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
}

test('56: no colour emoji anywhere: the lock on a harvest chip and on the worker screen is the drawn icon', async ({ page }) => {
  await demo(page);
  await page.getByTestId('harvest-open').click();
  const chips = page.getByTestId('harvest-chip');
  await expect(chips.first()).toBeVisible();
  expect(await page.locator('main').innerText()).not.toContain('🔒');
  expect(await chips.locator('svg[data-icon="lock"]').count(), 'a locked chip shows the drawn lock').toBeGreaterThan(0);
  await page.getByRole('heading', { level: 1 }).first().click();   // lp-13: an untouched form closes on Back without asking, so something is tapped first: the «leave?» dialog (and its buttons) are still there to be checked
  await page.goBack();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.getByRole('alertdialog').getByRole('button').nth(1).click();   // dt-5 (71): the form hides the tabs, so it is left through its own «leave?» question
  await goTab(page, 'more');
  await openWorkerView(page);
  await expect(page.getByTestId('worker-app')).toBeVisible();
  expect(await page.getByTestId('worker-app').innerText()).not.toContain('🔒');
});

test('57: a shortage of crates and a setup to-do are not a red lock: red is for «do not harvest» only', async ({ page }) => {
  await demo(page);
  await page.getByTestId('loads-line').click();
  await expect(page.getByTestId('tomorrow-facts').first()).toBeVisible();   // hata-67: the board shows facts (no «short» chip any more); nothing on it is a red lock either
  expect(await page.getByTestId('sheet-loads').locator('.blocked').count()).toBe(0);
  await page.getByTestId('sheet-close').click();
  await openSettings(page);
  const missing = page.locator('[data-testid="readiness"] li[data-ok="no"] .ds-chip');   // dv-28: the to-do word is a Status chip now (it was a .badge)
  expect(await missing.count()).toBeGreaterThan(0);
  for (const chip of await missing.all()) expect(await chip.evaluate((e) => e.classList.contains('blocked') || e.getAttribute('data-status') === 'blocked')).toBe(false);
  for (const chip of await missing.all()) await expect(chip).toHaveAttribute('data-tone', 'warn');   // ev-65 (5): ds.css styles by data-tone, so the tone is asserted there too: «Λείπει» is the amber to-do (warn), never `blocked`
});

test('58: every row of Άλλα has its own icon (no two rows share a drawing)', async ({ page }) => {
  await demo(page);
  await goTab(page, 'more');
  const shapes = await page.locator('.more-menu-icon path').evaluateAll((els) => els.map((e) => e.getAttribute('d') ?? ''));
  expect(shapes.length).toBeGreaterThanOrEqual(8);   // dv-11b: eight rows once «Προβολή εργάτη» moved to Ρυθμίσεις και σύνδεση
  expect(await page.getByTestId('more-menu').locator('button.ds-lrow').count(), 'every row has an icon').toBe(shapes.length);
  expect(new Set(shapes).size, 'two rows share an icon').toBe(shapes.length);
});

test('65: «Πηγή: υπογεγραμμένη ετικέτα» is said once on Σήμερα, not under every card', async ({ page }) => {
  await demo(page);
  const list = await openCutList(page);
  expect(await list.getByTestId('cut-source').count()).toBeLessThanOrEqual(1);
  expect(await list.locator('[data-testid="cut"] [data-testid="cut-source"]').count()).toBe(0);
});

test('67: the Ταμείο note is a quiet note (not the amber error box) and «+ Έσοδο» / «+ Έξοδο» are not two identical primaries', async ({ page }) => {
  await demo(page);
  await goTab(page, 'more');
  await page.getByTestId('open-money').click();
  const note = page.getByTestId('money-notbooks');
  await expect(note).toBeVisible();
  expect(await note.evaluate((e) => e.classList.contains('draft'))).toBe(false);
  const bg = async (id: string): Promise<string> => page.getByTestId(id).evaluate((e) => getComputedStyle(e).backgroundColor);
  expect(await bg('money-add-in')).not.toBe(await bg('money-add-out'));
});
