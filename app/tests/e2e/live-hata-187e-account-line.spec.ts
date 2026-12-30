import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';

// hata-187e: on «Ρυθμίσεις και σύνδεση», signed in, the e-mail address ran into the farm-code line («bora@example.orgΚωδικός»). A space or a line break keeps them apart. MOCK backend: nothing leaves the machine.
const EMAIL = 'bora@example.org';
const GRANT = { access_token: 'a-new', refresh_token: 'r-new', expires_in: 3600, user: { id: 'u-new', email: EMAIL } };

async function signedIn(page: Page, lang: string) {
  const answer = (body: string) => ({ status: 200, contentType: 'application/json', body });
  await page.route('**/mock/auth/v1/otp', (r) => r.fulfill(answer('{}')));
  await page.route('**/mock/auth/v1/verify', (r) => r.fulfill(answer(JSON.stringify(GRANT))));
  await page.route('**/mock/rest/v1/rpc/accept_invitation', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{"code":"P0002","message":"no invitation"}' }));
  await page.route('**/mock/rest/v1/farm_members*', (r) => r.fulfill(answer('[]')));
  await page.addInitScript((l) => localStorage.setItem('lang', l), lang);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await openSettings(page);
  await page.getByTestId('sign-in').locator('input').first().fill(EMAIL);
  await page.getByTestId('signin-send').click();
  await page.getByTestId('sign-in').locator('input').nth(1).fill('123456');
  await page.getByTestId('signin-verify').click();
  await expect(page.getByTestId('create-farm')).toBeVisible();
}

/** True when the farm code is apart from the address: on a lower line, or on the same line with a horizontal space one can see. */
const apart = (page: Page) => page.getByTestId('signed-in').evaluate((card) => {
  const address = card.querySelector('.mail-address')!.getBoundingClientRect();
  const first = [...card.querySelector('[data-testid="farm-id"]')!.getClientRects()].find((r) => r.width > 0)!;
  return first.top >= address.bottom - 0.5 || first.left - address.right >= 3;
});

for (const lang of ['el', 'tr', 'en', 'hi']) for (const sun of [false, true]) {
  test(`${lang}${sun ? ', Daylight mode (112.5 %)' : ''}: the farm code does not touch the address`, async ({ page }) => {
    await signedIn(page, lang);
    if (sun) await page.evaluate(() => { document.documentElement.dataset.sun = ''; });
    for (const width of [430, 390, 375]) {
      await page.setViewportSize({ width, height: 812 });
      expect.soft(await apart(page), `${width} px`).toBe(true);
    }
  });
}
