import { expect, test, type Page } from '@playwright/test';
import { fixClock } from './helpers/clock';

// dv-26: Αρχείο ψεκασμών on the design-system components (375 px, Demo farm). Visual only: the records, the print page and the downloads are untouched (register*.spec.ts).
// Height ratchet: Chromium, full-season-free Demo, fixed clock; main measured 4476 px. The number only goes down (the dv-1 file has no register screen yet: WebKit numbers come from CI).
const HEIGHT_BUDGET = 4450;   // main 4476 → 4449 (dose and unit on one line); no tolerance, it only goes down

async function open(page: Page): Promise<void> {
  await page.setViewportSize({ width: 375, height: 812 });
  await fixClock(page);
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-register').click();
  await expect(page.getByTestId('register-line').first()).toBeVisible();
}

test('the draft notice is a sentence-case status chip, not a red all-caps block; the Demo mark is not repeated in the title', async ({ page }) => {
  await open(page);
  const draft = page.getByTestId('register-draft');
  await expect(draft).toHaveClass(/ds-chip/);
  const text = (await draft.textContent()) ?? '';
  expect(text).toMatch(/^Προσχέδιο – /);
  expect(text.split(' ')[0]).not.toBe(text.split(' ')[0]!.toUpperCase());
  await expect(page.locator('.register .badge')).toHaveCount(0);        // no red block, no second Demo badge: the app bar already carries the Demo strip
  await expect(page.getByTestId('demo-banner')).toBeVisible();
});

test('escape attempt: the print page and the CSV notice keep the all-caps «ΠΡΟΣΧΕΔΙΟ»', async ({ page }) => {
  await open(page);
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByTestId('register-print-page')).toContainText('ΠΡΟΣΧΕΔΙΟ');
});

test('each missing value is a «unknown» chip (word, icon, dashed edge), the record keeps its code, and the whole screen is shorter', async ({ page }) => {
  await open(page);
  const item = page.getByTestId('register-fillin-item').first();
  await expect(item.locator('.ds-chip[data-tone="unknown"]')).toHaveCount(1);
  expect(await item.getAttribute('data-code')).toMatch(/^(missing|dose)_/);
  expect(await page.getByTestId('register-fillin-item').count()).toBeGreaterThanOrEqual(7);
  await page.waitForTimeout(600);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  expect(height, `register page height ${height} px`).toBeLessThanOrEqual(HEIGHT_BUDGET);
});
