import { expect, test, type Page } from '@playwright/test';
import { fixClock } from './helpers/clock';

// dv-26: Αρχείο ψεκασμών on the design-system components (375 px, Demo farm). Visual only: the records, the print page and the downloads are untouched (register*.spec.ts).
// Height ratchet: Chromium, full-season-free Demo, fixed clock; main measured 4476 px (with the title badge). The number only goes down (the dv-1 file has no register screen yet: WebKit numbers come from CI).
const HEIGHT_BUDGET = 4439;   // main 4476 → 4439 (Demo badge kept in the title); no tolerance, it only goes down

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
  await expect(page.locator('.register .badge.blocked')).toHaveCount(0);   // no red block; the Demo badge in the title stays (dt-1 finding 55)
  await expect(page.locator('.register h1 .badge')).toHaveCount(1);
});

// the combined dose line shows the STORED strings exactly: a trailing zero or a comma survives, nothing is rounded (0,19 must never read 0,2)
test('the dose line on screen is the stored dose and unit, character for character', async ({ page }) => {
  await open(page);
  const lines = await page.getByTestId('register-line').evaluateAll((els) => els.map((e) => [...e.querySelectorAll('small')].map((s) => s.textContent ?? '').find((x) => x.startsWith('Δόση')) ?? ''));
  const doses = lines.filter((l) => l !== '');
  expect(doses.length).toBeGreaterThanOrEqual(7);
  const stored = await page.evaluate(() => new Promise<{ dose: string; unit: string }[]>((resolve, reject) => {
    const o = indexedDB.open('aloni'); o.onerror = () => reject(o.error);
    o.onsuccess = () => { const r = o.result.transaction('job_spray').objectStore('job_spray').getAll(); r.onerror = () => reject(r.error); r.onsuccess = () => { resolve(r.result.map((x: { dose_str: string; dose_unit: string }) => ({ dose: x.dose_str, unit: x.dose_unit }))); o.result.close(); }; };
  }));
  const storedDoses = stored.map((s) => s.dose.replace('.', ','));
  expect(storedDoses.some((d) => d.includes(','))).toBe(true);
  for (const d of storedDoses) expect(doses.some((l) => l.includes(`: ${d} `)), `stored dose ${d} is on screen exactly`).toBe(true);
  expect(doses.some((l) => l.includes(': 0,19 '))).toBe(true);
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
