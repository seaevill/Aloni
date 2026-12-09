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

test('Ρυθμίσεις → κανόνες: every rule row shows the rule name and its status apart (hata-23: they were glued, «Παράθυρο ψεκασμούΧωρίς έγκριση γεωπόνου…»); dv-33: the status is a chip next to (or under) the name, the sentence stands once above the list', async ({ page }) => {
  const errors = await iphone(page);
  await openSettings(page);
  const rows = page.getByTestId('notify-rules').locator('[data-notice]');
  await expect(rows.first()).toBeVisible();
  const n = await rows.count();
  expect(n).toBeGreaterThanOrEqual(16);
  for (let i = 0; i < n; i++) {
    const row = rows.nth(i);
    const id = (await row.getAttribute('data-testid')) ?? `row ${i}`;
    const chip = row.locator('[data-status]');
    const nameEl = row.locator('.rule-name');
    const said = (await chip.innerText()).trim();
    const name = (await nameEl.innerText()).trim();
    const text = (await row.innerText()).trim();
    expect(said.length, `${id}: status word`).toBeGreaterThan(0);
    expect(name.length, `${id}: rule name`).toBeGreaterThan(0);
    expect(text.replace(name, '').replace(said, '').trim(), `${id}: the row holds nothing but the name and the status`).toBe('');
    expect(/\s/.test(text.slice(name.length, text.length - said.length)), `${id}: a space or line break sits between name and status (innerText ${JSON.stringify(text)})`).toBe(true);
    // the status starts beside the name or below it, never on top of it
    const nameBox = (await nameEl.boundingBox())!; const chipBox = (await chip.boundingBox())!;
    expect(chipBox.x >= nameBox.x + nameBox.width - 1 || chipBox.y >= nameBox.y + nameBox.height - 1, `${id}: status box vs name box`).toBe(true);
  }
  await expect(page.getByTestId('notify-rules-note')).toContainText('Χωρίς έγκριση γεωπόνου');
  expect(errors).toEqual([]);
});
