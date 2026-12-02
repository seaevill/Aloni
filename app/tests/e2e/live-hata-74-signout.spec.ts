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

// hata-85 (follow-ups of hata-74)
const storedFlag = (page: Page) => page.evaluate(() => new Promise<unknown>((done) => { const r = indexedDB.open('aloni'); r.onerror = () => done('unreadable'); r.onsuccess = () => { const g = r.result.transaction('settings').objectStore('settings').get('signout_not_reached'); g.onsuccess = () => { r.result.close(); done((g.result as { value?: unknown } | undefined)?.value); }; g.onerror = () => done('unreadable'); }; }));
test('the «not closed on the server» notice survives a reload, and a later sign-in + sign-out that the server hears clears it', async ({ page }) => {
  let logoutAnswer: 'ok' | 'offline' = 'offline';
  await mock(page, 'offline');
  await page.unroute('**/mock/auth/v1/logout*');
  await page.route('**/mock/auth/v1/logout*', (r) => (logoutAnswer === 'ok' ? r.fulfill({ status: 204, body: '' }) : r.abort('internetdisconnected')));
  await signIn(page);
  await page.getByTestId('signout').click();
  await expect(page.getByTestId('signout-offline')).toBeVisible();
  await page.reload();
  await noOwnerShell(page);
  await expect(page.getByTestId('signout-offline')).toBeVisible();          // still honest after a reload
  expect(JSON.stringify(await page.evaluate(() => Object.entries(localStorage)))).not.toContain('a-owner');
  logoutAnswer = 'ok';
  await page.getByTestId('sign-in').locator('input').first().fill('bora@example.org'); await page.getByTestId('signin-send').click();
  await page.getByTestId('sign-in').locator('input').nth(1).fill('123456'); await page.getByTestId('signin-verify').click();
  await expect(page.locator('nav.tabs')).toHaveCount(1);
  await openSettings(page);
  const answered = page.waitForResponse('**/mock/auth/v1/logout*');
  await page.getByTestId('signout').click();
  await noOwnerShell(page);
  await answered;
  await expect(page.getByTestId('signout-offline')).toHaveCount(0);
  await expect.poll(() => storedFlag(page)).toBe(false);                      // the server answered, so the flag (true until now) is written false; a reload before this would honestly keep the notice
  await page.reload();
  await noOwnerShell(page);
  await expect(page.getByTestId('signout-offline')).toHaveCount(0);
});

test('after a sign-out and a new sign-in, a refresh the server refuses (signed out from another device) shows the owner screens with the warn chip, not the lock screen', async ({ page }) => {
  await mock(page, 'ok');
  await signIn(page);
  await page.getByTestId('signout').click();
  await noOwnerShell(page);
  await page.unroute('**/mock/auth/v1/verify');
  await page.route('**/mock/auth/v1/verify', (r) => r.fulfill(json({ ...GRANT, expires_in: 30 })));       // about to expire: the next start refreshes it
  await page.route('**/mock/auth/v1/token*', (r) => r.fulfill(json({ error: 'invalid_grant' }, 400)));    // the other device signed this account out everywhere
  await page.getByTestId('sign-in').locator('input').first().fill('bora@example.org'); await page.getByTestId('signin-send').click();
  await page.getByTestId('sign-in').locator('input').nth(1).fill('123456'); await page.getByTestId('signin-verify').click();
  await expect(page.locator('nav.tabs')).toHaveCount(1);
  const refused = page.waitForResponse('**/mock/auth/v1/token*');
  await page.reload();
  await refused;                                                              // the refresh was refused: this phone is signed out here too
  await expect(page.getByTestId('worker-signedout')).toHaveCount(0);          // …but not locked: a stale «owner» role would show only the sign-in screen
  await expect(page.locator('nav.tabs')).toHaveCount(1);                      // the owner's screens (and the data on the phone) stay
});
