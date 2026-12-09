import { expect, test } from '@playwright/test';
import { openSettings } from './helpers/tabs';

test.use({ viewport: { width: 375, height: 812 } });

// dv-28 (4/n): with the live features on (the e2e build), Ρυθμίσεις still has ONE primary button: «Αποστολή» of the sign-in card (the Demo button steps down, the go-live button is closed until its list is ok).
// The sign-in and go-live blocks are ds Cards too, with no old `.card`.
test('Ρυθμίσεις (live build): signed out, the only primary is the sign-in button; sign-in and go-live are Cards', async ({ page }) => {
  await page.goto('/');
  await openSettings(page);
  const shape = await page.evaluate(() => ({
    legacy: document.querySelectorAll('main .card').length,
    nested: document.querySelectorAll('.ds-card .ds-card').length,
    cards: ['sign-in', 'golive'].filter((x) => document.querySelector(`[data-testid="${x}"]`)?.classList.contains('ds-card')),
    primaries: [...document.querySelectorAll<HTMLElement>('main .btn')]
      .filter((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0; })
      .filter((b) => !b.classList.contains('secondary') && !b.classList.contains('quiet') && !b.classList.contains('danger') && !b.hasAttribute('disabled'))
      .map((b) => b.dataset.testid),
  }));
  expect(shape).toEqual({ legacy: 0, nested: 0, cards: ['sign-in', 'golive'], primaries: ['signin-send'] });
  await expect(page.getByTestId('golive-start')).toBeDisabled();
});
