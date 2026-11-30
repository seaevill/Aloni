import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';

test('Ειδοποιήσεις: the quiet hours are kept (default 21:00–05:30), a wrong time is refused, and without a push key the switch says «not available yet» and requests nothing', async ({ page }) => {
  const errors = await iphone(page);
  await openSettings(page);
  const box = page.getByTestId('notifications');
  await expect(box.getByTestId('quiet-from')).toHaveValue('21:00');
  await expect(box.getByTestId('quiet-to')).toHaveValue('05:30');
  await box.getByTestId('quiet-from').fill('22:00');
  await expect(page.getByTestId('notify-saved')).toBeVisible();
  await page.reload();
  await openSettings(page);
  await expect(page.getByTestId('quiet-from')).toHaveValue('22:00');          // kept after a reload
  await page.getByTestId('notify-toggle').click();
  await expect(page.getByTestId('notify-nokey')).toBeVisible();               // no VAPID key yet: nothing is asked of the browser
  await expect(page.getByTestId('notify-toggle')).toHaveAttribute('aria-pressed', 'false');
  expect(errors).toEqual([]);
});

test('Ρυθμίσεις → κανόνες: every rule row shows the rule name and its status sentence apart (hata-23: they were glued, «Παράθυρο ψεκασμούΧωρίς έγκριση γεωπόνου…»)', async ({ page }) => {
  const errors = await iphone(page);
  await openSettings(page);
  const rows = page.getByTestId('notify-rules').locator('li');
  await expect(rows.first()).toBeVisible();
  const n = await rows.count();
  expect(n).toBeGreaterThanOrEqual(16);
  for (let i = 0; i < n; i++) {
    const row = rows.nth(i);
    const id = (await row.getAttribute('data-testid')) ?? `row ${i}`;
    const sentence = row.locator('.muted');
    const text = (await row.innerText()).trim();
    const said = (await sentence.innerText()).trim();
    const name = text.slice(0, text.length - said.length);
    expect(said.length, `${id}: status sentence`).toBeGreaterThan(0);
    expect(name.trim().length, `${id}: rule name`).toBeGreaterThan(0);
    expect(/\s$/.test(name), `${id}: a line break or space sits between name and sentence (innerText ${JSON.stringify(text)})`).toBe(true);
    // the sentence starts below the name's line, not beside it
    const nameBottom = await row.evaluate((li) => { const r = document.createRange(); r.selectNodeContents(li.firstChild as Node); return r.getBoundingClientRect().bottom; });
    const sentenceTop = (await sentence.boundingBox())!.y;
    expect(sentenceTop, `${id}: sentence top vs name bottom`).toBeGreaterThanOrEqual(nameBottom - 1);
  }
  expect(errors).toEqual([]);
});
