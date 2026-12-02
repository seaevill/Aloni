import { expect, test, type Page } from '@playwright/test';
import { settleHistory } from './helpers/sheet';
import { openSettings } from './helpers/tabs';

// hata-11: signed out with a record still on the phone. The chip must be a WARN chip with the «saved on the phone, sent when an account connects» line (never a calm «1 δεν έχει σταλεί ακόμα» for ever),
// and «Αποσύνδεση» with an unsent record asks first. Against the MOCK backend (nothing leaves the machine).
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

test('«Αποσύνδεση» with an unsent record asks first; cancel keeps the session; confirming signs out and leaves only the sign-in screen', async ({ page, context }) => {
  await mock(page);
  await goLive(page);
  await context.setOffline(true);
  await addParcel(page, 'Νέο χωράφι');
  await expect(page.getByTestId('mark-phone')).toHaveCount(1);                       // written without signal: waiting in the outbox
  await openSettings(page);
  await page.getByTestId('signout').click();
  await expect(page.getByTestId('signout-warn')).toContainText('δεν έχουν σταλεί');   // the question names the count of unsent records
  await expect(page.getByTestId('signed-in')).toBeVisible();                         // nothing happened yet
  await page.getByTestId('signout-cancel').click();
  await expect(page.getByTestId('signout-warn')).toHaveCount(0);
  await expect(page.getByTestId('signed-in')).toBeVisible();                         // cancel keeps the account
  await page.getByTestId('signout').click();
  await page.getByTestId('signout-confirm').click();
  await expect(page.getByTestId('sign-in')).toBeVisible();                           // now signed out (hata-74: and the owner's screens are gone, so the chip is only checked in the dead-session test below)
  await expect(page.locator('nav.tabs')).toHaveCount(0);
});

test('a session the auth server refuses (400) with an unsent record leaves a warn chip on the owner screens', async ({ page }) => {
  await mock(page);
  await goLive(page);
  await page.route('**/mock/rest/v1/rpc/apply_ops', (r) => r.abort('internetdisconnected'));      // the record cannot be sent: it waits in the outbox
  await addParcel(page, 'Νέο χωράφι');
  await expect(page.getByTestId('mark-phone')).toHaveCount(1);                       // written without signal: waiting in the outbox
  await page.route('**/mock/auth/v1/token*', (r) => r.fulfill(json({ error: 'invalid_grant' }, 400)));
  await page.evaluate(() => new Promise<void>((done) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const tx = r.result.transaction('settings', 'readwrite'); const st = tx.objectStore('settings'); const g = st.get('auth_session'); g.onsuccess = () => { const v = g.result; v.value = { ...v.value, expires_at: 1 }; st.put(v); }; tx.oncomplete = () => done(); }; }));   // the access token ran out: the next use refreshes it
  await page.reload();
  const chip = page.getByTestId('sync-chip');
  await expect(chip).toContainText('Θα σταλεί όταν συνδεθεί λογαριασμός');            // the existing «saved on the phone» line, not a calm count
  await expect(chip).toHaveClass(/warn/);
  await expect(chip).not.toContainText('δεν έχει σταλεί ακόμα');   // hata-73: the chip's own words for a waiting record changed («μη συγχρονισμένο» → «δεν έχει σταλεί ακόμα»); the guard keeps the same meaning
});

test('«Αποσύνδεση» with nothing waiting signs out at once (no needless question)', async ({ page }) => {
  await mock(page);
  await goLive(page);
  await openSettings(page);
  await page.getByTestId('signout').click();
  await expect(page.getByTestId('sign-in')).toBeVisible();
  await expect(page.getByTestId('signout-warn')).toHaveCount(0);
});
