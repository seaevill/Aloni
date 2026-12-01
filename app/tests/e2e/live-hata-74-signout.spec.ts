import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';

// hata-74: «Αποσύνδεση» must end the session on the auth server too (POST /auth/v1/logout, refresh token revoked), and an owner phone that signed out
// must show only the sign-in screen, never the owner's screens. Against the MOCK backend (nothing leaves the machine).
test.use({ viewport: { width: 375, height: 812 } });
const GRANT = { access_token: 'a-owner', refresh_token: 'r-owner', expires_in: 3600, user: { id: 'u-owner', email: 'bora@example.org' } };
const json = (body: unknown, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(body) });

async function mock(page: Page, logoutAnswer: 'ok' | 'offline') {
  const logouts: Array<{ auth: string | undefined; url: string }> = [];
  await page.route('**/mock/auth/v1/otp', (r) => r.fulfill(json({})));
  await page.route('**/mock/auth/v1/verify', (r) => r.fulfill(json(GRANT)));
  await page.route('**/mock/auth/v1/logout*', (r) => { logouts.push({ auth: r.request().headers()['authorization'], url: r.request().url() }); return logoutAnswer === 'ok' ? r.fulfill({ status: 204, body: '' }) : r.abort('internetdisconnected'); });
  await page.route('**/mock/rest/v1/rpc/accept_invitation', (r) => r.fulfill(json({ code: 'P0002', message: 'there is no open invitation' }, 404)));
  return logouts;
}

async function signIn(page: Page) {
  await page.goto('/');
  await openSettings(page);
  await page.getByTestId('sign-in').locator('input').first().fill('bora@example.org'); await page.getByTestId('signin-send').click();
  await page.getByTestId('sign-in').locator('input').nth(1).fill('123456'); await page.getByTestId('signin-verify').click();
  await expect(page.getByTestId('signed-in')).toBeVisible();
}

const noOwnerShell = async (page: Page) => {
  await expect(page.getByTestId('sign-in')).toBeVisible();
  await expect(page.locator('nav.tabs')).toHaveCount(0);
  await expect(page.locator('[data-fab-yield], [data-testid="open-settings"], [data-testid="open-stock"]')).toHaveCount(0);
};

test('«Αποσύνδεση» calls the server logout with the access token, then only the sign-in screen remains (also after a reload and on owner addresses)', async ({ page }) => {
  const logouts = await mock(page, 'ok');
  await signIn(page);
  await page.getByTestId('signout').click();
  await expect.poll(() => logouts.length).toBe(1);
  expect(logouts[0]!.auth).toBe('Bearer a-owner');
  expect(logouts[0]!.url).toContain('scope=global');                      // every session of this account, so a lost phone is cut off too
  await noOwnerShell(page);
  await expect(page.getByTestId('signout-offline')).toHaveCount(0);         // the server answered: nothing to warn about
  await page.reload();
  await noOwnerShell(page);
  for (const hash of ['#/own/more', '#/own/parcels', '#/own/stock', '#/own/today']) { await page.goto(`/${hash}`); await noOwnerShell(page); }   // escape attempt
});

test('«Αποσύνδεση» without a connection still clears the phone and says the server session is NOT closed yet', async ({ page }) => {
  const logouts = await mock(page, 'offline');
  await signIn(page);
  await page.getByTestId('signout').click();
  await expect.poll(() => logouts.length).toBe(1);
  await noOwnerShell(page);
  await expect(page.getByTestId('signout-offline')).toContainText('δεν έκλεισε στον διακομιστή');
});
