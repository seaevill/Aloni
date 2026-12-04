import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';
import { settleHistory } from './helpers/sheet';
import { REFUSE_WRITE, refuseWrite, rowsOf } from './helpers/refuse-write';

// hata-143l (part 1): the go-live button. When everything went up but the phone's switch (`sync_enabled`) could not be written, the button stayed «busy» for ever and nothing was said. Now it says
// «Κάτι πήγε στραβά. Δοκιμάστε ξανά.», the button is free again, and the next tap finishes without sending the records a second time (they have already left the queue).
// The refusal comes from the test side only (puts into the one settings key); the server is the e2e MOCK, answered by this file.
test.describe.configure({ retries: 0 });

const SAID = 'Κάτι πήγε στραβά. Δοκιμάστε ξανά.';
const GRANT = { access_token: 'a-owner', refresh_token: 'r-owner', expires_in: 3600, user: { id: 'u-owner', email: 'bora@example.org' } };
const json = (body: unknown, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(body) });

async function mock(page: Page): Promise<{ applied: Array<Array<{ table: string }>> }> {
  const seen = { applied: [] as Array<Array<{ table: string }>> };
  await page.route('**/mock/auth/v1/otp', (r) => r.fulfill(json({})));
  await page.route('**/mock/auth/v1/verify', (r) => r.fulfill(json(GRANT)));
  await page.route('**/mock/rest/v1/rpc/accept_invitation', (r) => r.fulfill(json({ code: 'P0002', message: 'there is no open invitation' }, 404)));
  await page.route('**/mock/rest/v1/rpc/apply_ops', (r) => {
    const ops = (JSON.parse(r.request().postData() ?? '{}') as { p_ops: Array<{ op_id: string; table: string }> }).p_ops;
    seen.applied.push(ops);
    return r.fulfill(json(ops.map((o) => ({ op_id: o.op_id, status: 'applied' }))));
  });
  await page.route('**/mock/rest/v1/rpc/pull', (r) => r.fulfill(json({ rows: [], more: false, reset: false, cursor: { x: '1', s: 1, g: 'g1', v: 'owner' } })));
  return seen;
}

test('go live: a refused write of the switch says so, frees the button, leaves the switch off; the next tap finishes and does not send the records twice', async ({ page }) => {
  await page.addInitScript(REFUSE_WRITE);
  const seen = await mock(page);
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
      tx.oncomplete = () => done();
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
  const box = page.getByTestId('golive');
  const start = page.getByTestId('golive-start');
  await expect(start).toBeEnabled();
  const flag = async () => ((await rowsOf<{ key: string; value: unknown }>(page, 'settings')).find((r) => r.key === 'sync_enabled')?.value);
  await refuseWrite(page, { store: 'settings', keyPrefix: 'sync_enabled' });
  await start.click();
  await expect.soft(box.getByTestId('save-failed')).toHaveText(SAID);
  await expect.soft(start).toBeEnabled();                                  // not «busy» for ever
  await expect.soft(page.getByTestId('golive-busy')).toHaveCount(0);
  await expect.soft(page.getByTestId('golive-on')).toHaveCount(0);
  expect.soft(await flag()).not.toBe(true);                                // the switch is off
  expect(test.info().errors).toEqual([]);
  await refuseWrite(page, undefined);                                      // control: the next tap finishes
  await start.click();
  await expect(page.getByTestId('golive-on')).toBeVisible();
  expect(await flag()).toBe(true);
  expect(seen.applied.flat().filter((o) => o.table === 'parcels')).toHaveLength(1);   // the record went up once, in the first attempt
});
