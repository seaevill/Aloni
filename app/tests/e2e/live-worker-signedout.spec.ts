import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';

// hata-6: a worker's phone whose session dies (the auth server refuses the refresh, the worker is removed, «Αποσύνδεση») must NEVER turn into the OWNER app over the real farm's data.
// The phone remembers it is a worker phone (set when the invitation is claimed) and then shows only the sign-in screen.
const F = '33333333-3333-4333-8333-333333333333';
const NOW = '2026-11-20T06:00:00Z';
const GRANT = { access_token: 'a-w', refresh_token: 'r-w', expires_in: 30, user: { id: 'u-worker', email: 'worker@example.org' } };   // under a minute: every use refreshes it
const json = (body: unknown, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(body) });

async function mock(page: Page) {
  const state = { refuse: false, refreshes: 0 };
  const r = (table: string, row: Record<string, unknown>, seq: number) => ({ table, x: '5', seq, row: { farm_id: F, created_at: NOW, ...row } });
  const rows = [r('workers', { id: 'w1', name: 'Δοκιμή', user_id: 'u-worker' }, 1), r('parcels', { id: 'pa1', name: 'Κάτω Κάμπος', area_str: '0.5' }, 2)];
  await page.route('**/mock/auth/v1/otp', (x) => x.fulfill(json({})));
  await page.route('**/mock/auth/v1/verify', (x) => x.fulfill(json(GRANT)));
  await page.route('**/mock/auth/v1/token*', (x) => { state.refreshes += 1; return x.fulfill(state.refuse ? json({ error: 'invalid_grant' }, 400) : json(GRANT)); });
  await page.route('**/mock/rest/v1/rpc/accept_invitation', (x) => x.fulfill(json({ farms: [F] })));
  await page.route('**/mock/rest/v1/rpc/apply_ops', (x) => x.fulfill(json([])));
  await page.route('**/mock/rest/v1/rpc/pull', (x) => x.fulfill(json({ rows, more: false, reset: false, cursor: { x: '9', s: 2, g: 'g1', v: 'w' } })));
  return state;
}

async function signInAsWorker(page: Page) {
  await page.goto('/');
  await openSettings(page);
  await page.getByTestId('sign-in').locator('input').first().fill('worker@example.org');
  await page.getByTestId('signin-send').click();
  await page.getByTestId('sign-in').locator('input').nth(1).fill('123456');
  await page.getByTestId('signin-verify').click();
  await expect(page.getByTestId('worker-app')).toBeVisible();
}

const noOwnerShell = async (page: Page) => {
  await expect(page.getByTestId('sign-in')).toBeVisible();                       // the way back is the sign-in screen
  await expect(page.locator('nav.tabs')).toHaveCount(0);                         // no owner tab bar
  await expect(page.locator('[data-fab-yield], [data-testid="open-settings"], [data-testid="open-stock"]')).toHaveCount(0);   // no write buttons, no owner menu
  await expect(page.getByTestId('worker-app')).toHaveCount(0);                    // and no worker data either: nobody is signed in
};

test('the refresh is refused (400): the worker phone shows only the sign-in screen, never the owner app', async ({ page }) => {
  const state = await mock(page);
  await signInAsWorker(page);
  state.refuse = true;
  await page.reload();
  await expect.poll(() => state.refreshes).toBeGreaterThan(0);                   // the refusal really happened
  await noOwnerShell(page);
});

test('escape attempt: on a worker phone without a session an owner address (#/own/more, #/own/parcels) still shows only the sign-in screen', async ({ page }) => {
  const state = await mock(page);
  await signInAsWorker(page);
  state.refuse = true;
  await page.reload();
  await noOwnerShell(page);
  for (const hash of ['#/own/more', '#/own/parcels', '#/own/stock', '#/own/today']) {
    await page.goto(`/${hash}`);
    await noOwnerShell(page);
  }
});
