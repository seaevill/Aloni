import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { fixClock } from './helpers/clock';

// dv-26 (refresh): Αρχείο ψεκασμών on the design-system components (375 px, Demo farm). Visual only: the records, the print page and the downloads are untouched.
// Decision (right arm, with Bora's 11 Dec authority): the draft notice keeps today's emphasis (red «blocked» block, all-caps «ΠΡΟΣΧΕΔΙΟ»): that the audit record is a draft is a safety fact (the app never signs it).
// Height ratchet: Chromium, Demo, fixed clock, 375 px. main measured 4476 px; the number only goes down (the dv-1 file has no register screen yet: WebKit numbers come from CI).
const HEIGHT_BUDGET = 4465;   // measured on this PR (main 4476); it only goes down, never up

// sha256 of the five downloads and of the print page, measured on main (b08efa3ea) with the fixed clock; this PR must give the same bytes
const MAIN_SHA256: Record<string, string> = {
  print: 'eeebb1f704b5bcbd35cb24738edcff32929bdf516a5257421a24b1ed41eec041',
  csv: '4d0cdbf99b271ad5daf456b7acb86521c914e03d39bc7cba3cb35476a1ea34a9',
  machine: 'dc18d3615d3592ebe3bc4beb4c25808918eb35fae4e53c229e6a6088ef27ed91',
  warnings: '250a26ddf733618e5ff85fbb3c1b1e51a260a646c5c30fd5e35b24c0b7c94533',
  json: '6abeb794ebd6e73fcd486a706fb8c4cda8be4675e8f8f9986378acde00270fd8',
};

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

test('the draft notice keeps its emphasis: the red block, the all-caps «ΠΡΟΣΧΕΔΙΟ», no status chip', async ({ page }) => {
  await open(page);
  const draft = page.getByTestId('register-draft');
  await expect(draft).toHaveClass(/\bbadge\b/);
  await expect(draft).toHaveClass(/\bblocked\b/);
  await expect(draft).not.toHaveClass(/ds-chip/);
  await expect(draft).toHaveText('ΠΡΟΣΧΕΔΙΟ – το ετοίμασε η εφαρμογή, δεν είναι υπογεγραμμένο. Πρέπει να το ελέγξει και να το υπογράψει υπεύθυνο πρόσωπο.');
  await expect(page.locator('.register .badge.blocked')).toHaveCount(1);
  await expect(page.locator('.register [data-tone="unsigned"]')).toHaveCount(0);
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
  const plain = doses.map((l) => l.replace(/ /g, ' '));
  for (const s of stored) {
    const d = s.dose.replace('.', ',');
    expect(plain.some((l) => l.includes(`: ${d} `)), `stored dose ${d} is on screen exactly (then a space and the unit)`).toBe(true);
  }
  expect(plain.some((l) => l.includes(': 0,19 '))).toBe(true);
});

test('escape attempt: the print page and the downloads are byte for byte what main produced', async ({ page }) => {
  await open(page);
  const got: Record<string, string> = {};
  const sha = (s: string | Buffer) => createHash('sha256').update(s).digest('hex');
  for (const [key, tid] of [['csv', 'register-csv'], ['machine', 'register-csv-machine'], ['warnings', 'register-csv-warnings'], ['json', 'register-json']] as const) {
    const dl = page.waitForEvent('download');
    await page.getByTestId(tid).click();
    const path = test.info().outputPath(`${key}.out`); await (await dl).saveAs(path);
    got[key] = sha(readFileSync(path));
  }
  await page.emulateMedia({ media: 'print' });
  got.print = sha(await page.getByTestId('register-print-page').evaluate((e) => e.outerHTML));
  await expect(page.getByTestId('register-print-page')).toContainText('ΠΡΟΣΧΕΔΙΟ');
  console.log('SHA256', JSON.stringify(got));
  expect(got).toEqual(MAIN_SHA256);
});

test('each missing value is a «unknown» chip (word, icon, dashed edge), the record keeps its code, and the whole screen is not taller than main', async ({ page }) => {
  await open(page);
  const item = page.getByTestId('register-fillin-item').first();
  await expect(item.locator('.ds-chip[data-tone="unknown"]')).toHaveCount(1);
  expect(await item.getAttribute('data-code')).toMatch(/^(missing|dose)_/);
  expect(await page.getByTestId('register-fillin-item').count()).toBeGreaterThanOrEqual(7);
  // Settle by state, not time: fonts loaded, then the height must read the same on 3 consecutive frame pairs.
  await page.evaluate(() => document.fonts.ready);
  const height = await page.evaluate(async () => {
    const frames = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
    let last = -1; let same = 0;
    for (let i = 0; i < 200 && same < 3; i++) {
      await frames();
      const h = document.documentElement.scrollHeight;
      same = h === last ? same + 1 : 0; last = h;
    }
    if (same < 3) throw new Error('page height never settled');
    return last;
  });
  console.log('HEIGHT', height);
  expect(height, `register page height ${height} px`).toBeLessThanOrEqual(HEIGHT_BUDGET);
});
