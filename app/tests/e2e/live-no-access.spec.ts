import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';

// hata-93 (second audit S-07): the server closes a worker's membership (farm_members.active = false). It never says so: pull answers an empty reset. The phone asks its own farm_members row and then shows «Δεν έχετε πλέον πρόσβαση».
const F = '33333333-3333-4333-8333-333333333333';
const NOW = '2026-11-20T06:00:00Z';
const GRANT = { access_token: 'a-w', refresh_token: 'r-w', expires_in: 3600, user: { id: 'u-worker', email: 'worker@example.org' } };
const json = (body: unknown, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(body) });

async function mock(page: Page) {
  const state = { closed: false, pulls: 0, applies: 0 };
  const r = (table: string, row: Record<string, unknown>, seq: number) => ({ table, x: '5', seq, row: { farm_id: F, created_at: NOW, ...row } });
  const rows = [r('workers', { id: 'w1', name: 'Δοκιμή', user_id: 'u-worker' }, 1), r('parcels', { id: 'pa1', name: 'Κάτω Κάμπος', area_str: '0.5' }, 2)];
  await page.route('**/mock/auth/v1/otp', (x) => x.fulfill(json({})));
  await page.route('**/mock/auth/v1/verify', (x) => x.fulfill(json(GRANT)));
  await page.route('**/mock/auth/v1/token*', (x) => x.fulfill(json(GRANT)));
  await page.route('**/mock/rest/v1/rpc/accept_invitation', (x) => x.fulfill(json({ farms: [F] })));
  await page.route('**/mock/rest/v1/rpc/apply_ops', (x) => { state.applies += 1; return x.fulfill(json([])); });
  await page.route('**/mock/rest/v1/rpc/pull', (x) => { state.pulls += 1; return x.fulfill(json(state.closed ? { rows: [], more: false, reset: true, cursor: { x: '9', s: 2, g: 'g1', v: 'none' } } : { rows, more: false, reset: false, cursor: { x: '9', s: 2, g: 'g1', v: 'w' } })); });
  await page.route('**/mock/rest/v1/farm_members*', (x) => x.fulfill(json([{ active: !state.closed }])));
  return state;
}

test('the server closes the membership: a clear «no access» screen, sync stops, nothing is deleted', async ({ page }) => {
  const state = await mock(page);
  await page.goto('/');
  await openSettings(page);
  await page.getByTestId('sign-in').locator('input').first().fill('worker@example.org');
  await page.getByTestId('signin-send').click();
  await page.getByTestId('sign-in').locator('input').nth(1).fill('123456');
  await page.getByTestId('signin-verify').click();
  await expect(page.getByTestId('worker-app')).toBeVisible();
  state.closed = true;
  await page.reload();
  await expect(page.getByTestId('no-access')).toBeVisible();
  await expect(page.getByTestId('no-access')).toContainText('Δεν έχετε πλέον πρόσβαση');
  await expect(page.getByTestId('no-access').getByRole('button')).toHaveCount(0);         // nothing to press: no delete button
  await expect(page.getByTestId('worker-app')).toHaveCount(0);
  await expect(page.locator('nav.tabs')).toHaveCount(0);
  const pulls = state.pulls; await page.reload();                                          // a reload keeps the screen and fetches nothing more
  await expect(page.getByTestId('no-access')).toBeVisible();
  expect(state.pulls).toBe(pulls);
  await page.screenshot({ path: process.env.NOACCESS_SHOT ?? 'test-results/no-access-el-375.png' });
});

test('access is back (a new invitation): the next round opens the app again', async ({ page }) => {
  const state = await mock(page);
  await page.goto('/'); await openSettings(page);
  await page.getByTestId('sign-in').locator('input').first().fill('worker@example.org');
  await page.getByTestId('signin-send').click();
  await page.getByTestId('sign-in').locator('input').nth(1).fill('123456');
  await page.getByTestId('signin-verify').click();
  await expect(page.getByTestId('worker-app')).toBeVisible();
  state.closed = true; await page.reload();
  await expect(page.getByTestId('no-access')).toBeVisible();
  state.closed = false;
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.getByTestId('worker-app')).toBeVisible();
});
