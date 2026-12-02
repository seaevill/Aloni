import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { loadDemoAndSettle } from './helpers/demo';
import { openSettings } from './helpers/tabs';

// hata-72: the iPhone storage risk (Safari may delete the data of a site that is not on the Home Screen; storage the browser did not make persistent) is told on Σήμερα too, in ONE quiet line
// that opens the backup page. Same condition as the backup page (backup/warnings.ts). Real farm only, and only when there is something to lose.
const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';

async function env(page: Page, o: { persisted: boolean; standalone: boolean }): Promise<void> {
  await page.addInitScript(({ persisted, standalone }) => {
    Object.defineProperty(navigator, 'storage', { configurable: true, value: { persisted: () => Promise.resolve(persisted), persist: () => Promise.resolve(persisted), estimate: () => Promise.resolve({}) } });
    Object.defineProperty(navigator, 'standalone', { configurable: true, value: standalone });
  }, o);
}

async function saveController(page: Page): Promise<void> {
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-info').click();
  const inputs = page.locator('input.input');
  await inputs.nth(0).fill('Test Person'); await inputs.nth(1).fill('Test street 1'); await inputs.nth(2).fill('+30 000 0000000');
  await page.getByRole('button', { name: 'Αποθήκευση' }).click();
  await expect(page.getByTestId('sync-chip')).toContainText('Αποθηκεύτηκε στο τηλέφωνο');
  await page.getByRole('button', { name: 'Επιστροφή' }).click();
  await page.locator('nav.tabs [data-tab="today"]').click();
}

test.describe('iPhone', () => {
  test.use({ userAgent: IPHONE_UA, viewport: { width: 375, height: 812 } });

  test('not on the Home Screen, storage not persistent: one quiet line opens the backup page; none on an empty farm or the Demo', async ({ page }) => {
    await env(page, { persisted: false, standalone: false });
    await iphone(page);
    await expect(page.getByRole('button', { name: /Οθόνη Αφετηρίας: αλλιώς|εγγυάται ότι τα δεδομένα/ })).toHaveCount(0);        // an empty real farm has nothing to lose
    await saveController(page);
    const line = page.getByRole('button', { name: /Οθόνη Αφετηρίας: αλλιώς το iPhone/ });
    await expect(line).toBeVisible();
    await expect(line).toHaveClass(/muted/);                              // quiet, not a safety (red) line
    await line.click();
    await expect(page.getByTestId('backup-note')).toBeVisible();          // the backup page itself
    await openSettings(page);
    await loadDemoAndSettle(page);
    await page.locator('nav.tabs [data-tab="today"]').click();
    await expect(page.getByRole('button', { name: /Οθόνη Αφετηρίας: αλλιώς|εγγυάται ότι τα δεδομένα/ })).toHaveCount(0);        // never on the Demo farm (as the backup-age row)
  });

  test('on the Home Screen and storage persistent: no line', async ({ page }) => {
    await env(page, { persisted: true, standalone: true });
    await iphone(page);
    await saveController(page);
    await expect(page.getByTestId('backup-stale')).toBeVisible();         // there IS something to lose, so a missing line is not an empty-farm artefact
    await expect(page.getByRole('button', { name: /Οθόνη Αφετηρίας: αλλιώς|εγγυάται ότι τα δεδομένα/ })).toHaveCount(0);
  });
});
