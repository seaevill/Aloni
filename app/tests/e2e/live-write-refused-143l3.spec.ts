import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';
import { settleHistory } from './helpers/sheet';
import { REFUSE_WRITE, refuseWrite, rowsOf } from './helpers/refuse-write';
import { fillNewParcel } from './helpers/parcel-add';
import { openInfo } from './helpers/info';

// hata-143l (part 3), live build against the e2e MOCK: «Το είδα» on a record the server refused. The line may only leave the owner's view when the dismissal was STORED (outbox status 'dismissed').
// A refused write used to end as an uncaught rejection: the line stayed, but nothing was said and the owner could not tell «seen» from «nothing happened». Now it says «Κάτι πήγε στραβά. Δοκιμάστε ξανά.», the
// line (and the refused record) stays, and the next tap dismisses it. The refusal comes from the test side only (puts into the `outbox` store).
test.describe.configure({ retries: 0 });

const SAID = 'Κάτι πήγε στραβά. Δοκιμάστε ξανά.';
const GRANT = { access_token: 'a-owner', refresh_token: 'r-owner', expires_in: 3600, user: { id: 'u-owner', email: 'bora@example.org' } };
const json = (body: unknown, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(body) });

async function mock(page: Page): Promise<void> {
  await page.route('**/mock/auth/v1/otp', (r) => r.fulfill(json({})));
  await page.route('**/mock/auth/v1/verify', (r) => r.fulfill(json(GRANT)));
  await page.route('**/mock/rest/v1/rpc/accept_invitation', (r) => r.fulfill(json({ code: 'P0002', message: 'there is no open invitation' }, 404)));
  await page.route('**/mock/rest/v1/rpc/apply_ops', (r) => {
    const ops = (JSON.parse(r.request().postData() ?? '{}') as { p_ops: Array<{ op_id: string }> }).p_ops;
    return r.fulfill(json(ops.map((o) => ({ op_id: o.op_id, status: 'applied' }))));
  });
  await page.route('**/mock/rest/v1/rpc/pull', (r) => r.fulfill(json({ rows: [], more: false, reset: false, cursor: { x: '1', s: 1, g: 'g1', v: 'owner' } })));
}

/** A signed-in phone with one parcel, everything the go-live wizard asks for in place, the button still to press. Returns the browser errors. */
async function signedInPhone(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(REFUSE_WRITE);
  await mock(page);
  await page.goto('/');
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  await page.getByTestId('empty-state').locator('button').click();
  await page.locator('input.input').nth(0).fill('Κάτω Κάμπος'); await page.locator('input.input').nth(1).fill('0,5');
  await page.getByTestId('parcel-save').click();
  await page.evaluate(() => new Promise<void>((done) => {
    const r = indexedDB.open('aloni');
    r.onsuccess = () => {
      const tx = r.result.transaction('settings', 'readwrite'); const s = tx.objectStore('settings');
      s.put({ key: 'controller', value: { name: 'Bora', address: 'Megara', phone: '210' } });
      s.put({ key: 'business', value: { vat_id: '123456789', farm_name: 'Bora farm' } });
      s.put({ key: 'readiness', value: { migration: '0041', advisor: true } });
      s.put({ key: 'last_backup_at', value: new Date().toISOString() });
      tx.oncomplete = () => { r.result.close(); done(); };
    };
  }));
  await settleHistory(page);
  await page.reload();
  await openSettings(page);
  await page.getByTestId('sign-in').locator('input').first().fill('bora@example.org');
  await page.getByTestId('signin-send').click();
  await page.getByTestId('sign-in').locator('input').nth(1).fill('123456');
  await page.getByTestId('signin-verify').click();
  await expect(page.getByTestId('signed-in')).toBeVisible();
  return errors;
}

/** A live phone with one refused record: the server answers «rejected» to the second parcel. Returns the browser errors. */
async function liveWithRefusedRecord(page: Page): Promise<string[]> {
  const errors = await signedInPhone(page);
  await page.getByTestId('golive-start').click();
  await expect(page.getByTestId('golive-on')).toBeVisible();
  await page.route('**/mock/rest/v1/rpc/apply_ops', (r) => {                                  // from now on the server refuses every record
    const ops = (JSON.parse(r.request().postData() ?? '{}') as { p_ops: Array<{ op_id: string }> }).p_ops;
    return r.fulfill(json(ops.map((o) => ({ op_id: o.op_id, status: 'rejected', code: '23514', reason: 'harvest blocked: a spray on this planting has an unknown or running waiting (PHI) or re-entry (REI) period' }))));
  });
  await fillNewParcel(page, 'Νέο χωράφι', '0,7');                                             // q-2v: the add button by its test id, pressed once the previous screen's scroll-restore loop is over
  await page.getByTestId('parcel-save').click();
  await page.evaluate(() => window.dispatchEvent(new Event('online')));                       // a sync round now
  await expect(page.getByTestId('sync-rejected')).toBeVisible({ timeout: 15_000 });
  return errors;
}

test('«Το είδα»: a refused write of the dismissal says so, the line and the record stay; the next tap dismisses it once', async ({ page }) => {
  const errors = await liveWithRefusedRecord(page);
  const box = page.getByTestId('sync-rejected');
  const statuses = async () => (await rowsOf<{ status: string }>(page, 'outbox')).map((o) => o.status).filter((s) => s === 'rejected' || s === 'dismissed').sort();
  expect(await statuses()).toEqual(['rejected']);
  await refuseWrite(page, { store: 'outbox' });
  await box.getByRole('button', { name: 'Το είδα' }).click();
  await expect.soft(box.getByTestId('save-failed')).toHaveText(SAID);
  await expect.soft(box.getByTestId('sync-rejected-line')).toHaveCount(1);                    // the refused record is still shown: it never left the owner's view
  await expect.soft(box.getByRole('button', { name: 'Το είδα' })).toBeEnabled();
  expect.soft(await statuses()).toEqual(['rejected']);                                        // nothing was stored
  expect(test.info().errors).toEqual([]);                                                     // the soft checks above: all of them must hold
  expect(errors).toEqual([]);                                                                 // and the refusal is not an uncaught rejection
  await refuseWrite(page, undefined);                                                         // control: the next tap dismisses it
  await box.getByRole('button', { name: 'Το είδα' }).click();
  await expect(box).toHaveCount(0);
  expect(await statuses()).toEqual(['dismissed']);
  expect((await rowsOf(page, 'parcels')).length).toBe(2);                                     // dismissing deleted no record
});

// hata-143m: «Το είδα» when the dismissal LANDED (outbox status 'dismissed') and the read that refreshes the screen right after it is refused (test side: the next read of the outbox after that put). The screen says
// «Κάτι πήγε στραβά», the line stays, and the tap the message invites must NOT take the delete branch of `dismissRejected`: a dismissed op is what keeps the record's «phone only» mark and the «delete the data on this
// phone» guard (`unsentOps` counts `heldDismissed`). Losing it would let the owner wipe a phone that still holds a record the server never took.
const READ_AFTER_DISMISS = `(() => {
  const K = '__readAfterDismiss'; const st = () => { try { return sessionStorage.getItem(K); } catch (e) { return null; } };
  const put = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (v) { const r = put.apply(this, arguments); if (st() === 'armed' && this.name === 'outbox' && v && v.status === 'dismissed') sessionStorage.setItem(K, 'landed'); return r; };
  const bad = (self) => { if (st() === 'landed' && (self.objectStore ? self.objectStore.name : self.name) === 'outbox') { sessionStorage.setItem(K, 'refused'); throw new DOMException('read refused by the test', 'UnknownError'); } };
  for (const [proto, names] of [[IDBIndex.prototype, ['getAll', 'openCursor', 'openKeyCursor', 'get', 'count']], [IDBObjectStore.prototype, ['getAll', 'openCursor', 'get', 'count']]]) {
    for (const m of names) { const orig = proto[m]; proto[m] = function (...a) { bad(this); return orig.apply(this, a); }; }
  }
})();`;

test('«Το είδα»: the dismissal landed but the read after it was refused: the retry keeps the dismissed op (phone-only mark, wipe guard)', async ({ page }) => {
  await page.addInitScript(READ_AFTER_DISMISS);
  const errors = await liveWithRefusedRecord(page);
  const box = page.getByTestId('sync-rejected');
  const ops = async () => (await rowsOf<{ status: string; table: string }>(page, 'outbox')).filter((o) => o.status === 'rejected' || o.status === 'dismissed').map((o) => `${o.table}:${o.status}`).sort();
  expect(await ops()).toEqual(['parcels:rejected']);
  await page.evaluate(() => sessionStorage.setItem('__readAfterDismiss', 'armed'));
  await box.getByRole('button', { name: 'Το είδα' }).click();
  await expect.soft(box.getByTestId('save-failed')).toHaveText(SAID);                         // the screen could not refresh: it says so, the line stays
  await expect.soft(box.getByTestId('sync-rejected-line')).toHaveCount(1);
  expect.soft(await page.evaluate(() => sessionStorage.getItem('__readAfterDismiss'))).toBe('refused');   // the write did land and the read after it was the one refused
  expect.soft(await ops()).toEqual(['parcels:dismissed']);
  expect(test.info().errors).toEqual([]);
  await box.getByRole('button', { name: 'Το είδα' }).click();                                 // the tap the message invites
  await expect(box).toHaveCount(0);
  expect(await ops()).toEqual(['parcels:dismissed']);                                         // still there: nothing deleted it
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  await expect(page.getByTestId('mark-phoneonly')).toHaveCount(1);                            // the record is still marked «phone only»
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openInfo(page);
  await page.getByTestId('account-open').click();
  const sheet = page.getByTestId('sheet-account');
  await sheet.getByTestId('account-typed').fill('Bora farm');
  await expect(sheet.getByTestId('account-why')).toBeVisible();                               // the wipe guard still counts the record the server never took
  await expect(sheet.getByTestId('account-wipe')).toBeDisabled();
  expect(errors).toEqual([]);
});

// hata-143l part 1 NIT: «go live» fails at the server (ok:false) AND the phone refuses to write the switch. The screen must still tell what the SERVER said (`golive-failed`), because the result is set BEFORE the switch is
// written; a refusal of that write then adds «Κάτι πήγε στραβά». Setting the result after the write would lose the server's answer behind the refusal.
test('go live: the server fails and the switch cannot be written: both are said, the button is free, the switch stays off', async ({ page }) => {
  await signedInPhone(page);
  await page.route('**/mock/rest/v1/rpc/apply_ops', (r) => r.fulfill(json({ message: 'boom' }, 500)));   // the server's answer to the first (empty) call
  const box = page.getByTestId('golive');
  const start = page.getByTestId('golive-start');
  await expect(start).toBeEnabled();
  await refuseWrite(page, { store: 'settings', keyPrefix: 'sync_enabled' });
  await start.click();
  await expect.soft(box.getByTestId('golive-failed')).toBeVisible();                          // what the server said
  await expect.soft(box.getByTestId('save-failed')).toHaveText(SAID);                        // and that the phone could not store the switch
  await expect.soft(start).toBeEnabled();
  await expect.soft(page.getByTestId('golive-on')).toHaveCount(0);
  expect.soft((await rowsOf<{ key: string; value: unknown }>(page, 'settings')).find((r) => r.key === 'sync_enabled')?.value).not.toBe(true);
  expect(test.info().errors).toEqual([]);
});
