import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';

test.use({ viewport: { width: 375, height: 812 } });

// dv-28 (4/n), Ρυθμίσεις on the v2 components: every block is a ds Card (no old `.card`, cards never nest), the readiness checklist words are Status chips (icon + word + shape, not the old `.badge`),
// the view has ONE primary button. Nothing is dropped: every row and button of the screen is still opened from its new place.
async function primaries(page: Page): Promise<string[]> {
  return page.evaluate(() => [...document.querySelectorAll<HTMLElement>('main .btn')]
    .filter((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0; })
    .filter((b) => !b.classList.contains('secondary') && !b.classList.contains('quiet') && !b.classList.contains('danger') && !b.hasAttribute('disabled'))
    .map((b) => b.dataset.testid ?? (b.textContent ?? '').trim()));
}

test('Ρυθμίσεις: ds Cards, no old .card or .badge, one primary button, every block still there', async ({ page }) => {
  await iphone(page);
  await openSettings(page);
  await page.getByTestId('dev-section').locator('summary').click();   // opened: its checklist is part of the view too

  const shape = await page.evaluate(() => {
    const inCard = (x: string) => document.querySelector(`[data-testid="${x}"]`)?.closest('.ds-card') != null;
    const named = ['sun-toggle', 'demo-load', 'demo-season-load', 'readiness', 'backup-note', 'soon-days', 'notifications', 'dev-section'];
    return {
      legacy: document.querySelectorAll('main .card').length,
      badges: document.querySelectorAll('main .badge').length,
      nested: document.querySelectorAll('.ds-card .ds-card').length,
      outside: named.filter((x) => !inCard(x)),
    };
  });
  expect(shape).toEqual({ legacy: 0, badges: 0, nested: 0, outside: [] });

  const items = page.locator('[data-testid^="ready-"][data-ok]');                       // the checklist rows, owner part and developer part
  expect(await items.count()).toBe(5);
  for (const li of await items.all()) {
    await expect(li.locator('.ds-chip[data-status]')).toHaveCount(1);
    expect(await li.locator('.ds-chip svg').count()).toBe(1);                           // the icon is drawn, the word is the chip's text
    expect((await li.locator('.ds-chip').innerText()).trim().length).toBeGreaterThan(0);
  }
  await expect(page.getByTestId('ready-controller').locator('.ds-chip')).not.toHaveAttribute('data-status', 'blocked');   // «Λείπει» is a to-do, never the red stop

  expect(await primaries(page)).toEqual(['demo-load']);
  await page.evaluate(() => { const b = document.createElement('button'); b.className = 'btn'; b.dataset.testid = 'intruder'; b.textContent = 'x'; document.querySelector('main section')!.appendChild(b); });
  expect(await primaries(page)).toHaveLength(2);                                         // escape attempt: a second primary is seen by the same count
});

test('Ρυθμίσεις: nothing lost, every row and button opens from its new place', async ({ page }) => {
  await iphone(page);
  await openSettings(page);
  for (const id of ['sun-off', 'sun-on', 'demo-load', 'demo-season-load', 'this-phone', 'opened-from', 'backup-note', 'backup-sensitive', 'soon-days', 'notify-toggle', 'quiet-from', 'quiet-to', 'notify-rules', 'ready-controller']) await expect(page.getByTestId(id)).toBeVisible();
  await page.getByTestId('sun-on').click();
  await expect(page.getByTestId('sun-on')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('soon-days').fill('9');
  await page.getByTestId('soon-days').locator('xpath=ancestor::label/following-sibling::button').click();
  await expect(page.getByTestId('settings-saved')).toBeVisible();
  await page.getByTestId('demo-load').click();                                          // the Demo opens Σήμερα (ev-48): the button still works from the card
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await openSettings(page);
  await expect(page.getByRole('button', { name: /Αφαίρεση|Διαγραφή/ }).first()).toBeVisible();   // the danger button appears once a Demo exists
  expect(await primaries(page)).toEqual(['demo-load']);
});
