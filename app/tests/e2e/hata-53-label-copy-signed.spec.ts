import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';

// hata-53 (B10, agronomist F6): «Ίδια με την ετικέτα» copies a label dose, so it is offered ONLY for a signed label with ONE dose value.
// Unsigned or blocked label uses keep the dose field empty (typed by hand), the label card stays as it is, and recording is never refused (DECISIONS B1).
const CASES = [
  { name: 'unsigned', planting: 'Ρόκα · Ράχη', product: 'Δελταμεθρίνη 2,5% EC', status: 'Χωρίς υπογραφή γεωπόνου', button: false },
  { name: 'incomplete (blocked)', planting: 'Πράσο · Ανατολικό', product: 'Σπινοσάντ 48% SC', status: 'ΑΠΟΚΛΕΙΣΜΕΝΟ', button: false },
  { name: 'signed single value', planting: 'Σπανάκι · Μεγάλος Κάμπος', product: 'Υδροξείδιο του χαλκού 35% WG', status: 'Υπογραφή γεωπόνου', button: true },
] as const;

const loadSeason = async (page: Page) => {
  await iphone(page);
  await openSettings(page);
  await page.getByTestId('demo-season-load').click();
  await expect(page.locator('nav.tabs [data-tab="today"]')).toHaveAttribute('aria-current', 'page');      // ev-48: a finished load opens Σήμερα of the Demo farm
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
};

for (const c of CASES) {
  test(`season Demo, spray form, label ${c.name}: the copy button is ${c.button ? 'offered' : 'absent'}, the dose field starts empty`, async ({ page }) => {
    await loadSeason(page);
    await page.getByTestId('spray-open').click();
    await page.getByRole('button', { name: c.planting }).click();
    await page.getByRole('button', { name: c.product }).click();
    await expect(page.getByTestId('spray-label')).toContainText(c.status);
    await expect(page.getByTestId('spray-dose')).toHaveValue('');
    await expect(page.getByTestId('spray-dose-same')).toHaveCount(c.button ? 1 : 0);
    if (!c.button) { await page.getByTestId('spray-dose').fill('1,5'); await expect(page.getByTestId('spray-dose')).toHaveValue('1,5'); }   // typing by hand still works
  });
  test(`season Demo, job form, label ${c.name}: the copy button is ${c.button ? 'offered' : 'absent'}, the dose field starts empty`, async ({ page }) => {
    await loadSeason(page);
    await page.getByTestId('job-open').click();
    await page.getByRole('button', { name: c.planting }).click();
    await page.getByRole('button', { name: c.product }).click();
    await expect(page.getByTestId('job-label')).toContainText(c.status);
    await expect(page.getByTestId('job-dose')).toHaveValue('');
    await expect(page.getByTestId('job-dose-same')).toHaveCount(c.button ? 1 : 0);
    if (!c.button) { await page.getByTestId('job-dose').fill('1,5'); await expect(page.getByTestId('job-dose')).toHaveValue('1,5'); }
  });
}
