import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';

// hata-187e: on «Ρυθμίσεις και σύνδεση», signed in, the e-mail address ran into the farm-code line («bora@example.orgΚωδικός»). The farm code starts on its own line. MOCK backend: nothing leaves the machine.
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

/** How far the first line of the farm code starts below the address, in px (negative: they share a line). */
const gap = (page: Page) => page.getByTestId('signed-in').evaluate((card) => {
  const address = card.querySelector('.mail-address')!.getBoundingClientRect();
  return card.querySelector('[data-testid="farm-id"]')!.getClientRects()[0].top - address.bottom;
});

for (const lang of ['el', 'tr', 'en', 'hi']) for (const sun of [false, true]) {
  test(`${lang}${sun ? ', Daylight mode (112.5 %)' : ''}: the farm code is on its own line under the address`, async ({ page }) => {
    await signedIn(page, lang);
    if (sun) await page.evaluate(() => { document.documentElement.dataset.sun = ''; });
    for (const width of [430, 390, 375]) {
      await page.setViewportSize({ width, height: 812 });
      expect.soft(await gap(page), `${width} px`).toBeGreaterThanOrEqual(-0.5);
    }
  });
}
