import { expect, test, type Page } from '@playwright/test';
import { settleHistory } from './helpers/sheet';
import { openSettings } from './helpers/tabs';

// hata-98: a record the server keeps answering «not now» (deadlock) is shown as stuck after 5 rounds.
// Against the MOCK backend (nothing leaves the machine).
test.use({ viewport: { width: 375, height: 812 } });
const GRANT = { access_token: 'a-owner', refresh_token: 'r-owner', expires_in: 3600, user: { id: 'u-owner', email: 'bora@example.org' } };
const json = (body: unknown, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(body) });

async function mock(page: Page, refuse: RegExp | undefined = undefined) {
  await page.route('**/mock/auth/v1/otp', (r) => r.fulfill(json({})));
  await page.route('**/mock/auth/v1/verify', (r) => r.fulfill(json(GRANT)));
  await page.route('**/mock/rest/v1/rpc/accept_invitation', (r) => r.fulfill(json({ code: 'P0002', message: 'there is no open invitation' }, 404)));
  await page.route('**/mock/rest/v1/rpc/apply_ops', (r) => {
    const ops = (JSON.parse(r.request().postData() ?? '{}') as { p_ops: Array<{ op_id: string; row?: { name?: string } }> }).p_ops;
    return r.fulfill(json(ops.map((o) => (refuse && refuse.test(String(o.row?.name)) ? { op_id: o.op_id, status: 'rejected', code: 'P0001', reason: 'harvest blocked: the waiting period is not over' } : { op_id: o.op_id, status: 'applied' }))));
  });
  await page.route('**/mock/rest/v1/rpc/pull', (r) => r.fulfill(json({ rows: [], more: false, reset: false, cursor: { x: '1', s: 1, g: 'g1', v: 'owner' } })));
}

async function addParcel(page: Page, name: string) {
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  await page.locator('[data-testid="empty-state"], [data-testid="parcel-add"]').first().waitFor();      // the list has loaded: either «add a field» in the empty state or the add button
  if (await page.getByTestId('empty-state').count()) await page.getByTestId('empty-state').locator('button').click(); else await page.getByTestId('parcel-add').click();
  await page.locator('input.input').nth(0).fill(name); await page.locator('input.input').nth(1).fill('0,5');
  await page.getByTestId('parcel-save').click();
  await settleHistory(page);                                                         // the saved form leaves with history.back(); the page is loaded again right after (hata-60)
}

async function goLive(page: Page) {
  await page.goto('/');
  await addParcel(page, 'Κάτω Κάμπος');
  await page.evaluate(() => new Promise<void>((done) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const tx = r.result.transaction('settings', 'readwrite'); const s = tx.objectStore('settings'); s.put({ key: 'controller', value: { name: 'Bora', address: 'Megara', phone: '210' } }); s.put({ key: 'business', value: { vat_id: '123456789', farm_name: 'Bora farm' } }); s.put({ key: 'readiness', value: { migration: '0041', advisor: true } }); s.put({ key: 'last_backup_at', value: new Date().toISOString() }); tx.oncomplete = () => done(); }; }));
  await page.waitForLoadState('networkidle');      // the first load (and its service worker) is finished before the page is loaded again
  await page.goto('/');
  await openSettings(page);
  await page.getByTestId('sign-in').locator('input').first().fill('bora@example.org'); await page.getByTestId('signin-send').click();
  await page.getByTestId('sign-in').locator('input').nth(1).fill('123456'); await page.getByTestId('signin-verify').click();
  await expect(page.getByTestId('signed-in')).toBeVisible();
  await page.getByTestId('golive-start').click();
  await expect(page.getByTestId('golive-on')).toBeVisible();
}

test('hata-98: a record the server keeps holding with «not now» (40P01) shows «waiting» first and «the server is busy» after 5 rounds; it stays on the phone', async ({ page }) => {
  await mock(page);
  await goLive(page);
  let hits = 0;
  await page.route('**/mock/rest/v1/rpc/apply_ops', (r) => {
    const ops = (JSON.parse(r.request().postData() ?? '{}') as { p_ops: Array<{ op_id: string }> }).p_ops;
    hits += ops.length > 0 ? 1 : 0;
    return r.fulfill(json(ops.map((o) => ({ op_id: o.op_id, status: 'rejected', code: '40P01', reason: 'deadlock detected' }))));
  });
  await addParcel(page, 'Νέο χωράφι');
  const chip = page.getByTestId('sync-chip');
  await expect.poll(() => hits).toBeGreaterThanOrEqual(1);
  await expect(chip).toContainText('δεν έχει σταλεί ακόμα');
  await expect(chip).not.toContainText('Ο συγχρονισμός δουλεύει');
  await expect(chip).not.toContainText('απασχολημένος');                              // one hold is «waiting, will retry», not «stuck»
  for (let want = hits + 1; want <= 5; want++) { await page.evaluate(() => window.dispatchEvent(new Event('online'))); await expect.poll(() => hits).toBeGreaterThanOrEqual(want); }
  await expect(chip).toContainText('Ο διακομιστής είναι απασχολημένος');
  await expect(chip).toHaveClass(/warn/);
  await expect(chip).not.toContainText('Ο συγχρονισμός δουλεύει');
  await expect(page.getByTestId('mark-phone')).toHaveCount(1);                       // never deleted, never «refused»
  await expect(page.getByTestId('mark-rejected')).toHaveCount(0);
  if (process.env.H98_SHOT) await chip.screenshot({ path: process.env.H98_SHOT });
});
