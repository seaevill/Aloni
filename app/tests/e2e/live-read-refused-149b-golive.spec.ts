import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';
import { settleHistory } from './helpers/sheet';
import { REFUSE_READ_KEY, refuseReadKey } from './helpers/refuse-write';

// hata-149 part 2 (NIT): the go-live card after a refused read AND while the retry is still reading. The switch and the list must follow the READ, not «not failed»: during the retry the old list is not an answer.
// The retry is held (test side) by a second connection that keeps a read-write transaction on `settings` open, so the app's own read waits; releasing it lets the read finish.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 } });
const json = (body: unknown, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(body) });
const GRANT = { access_token: 'a-owner', refresh_token: 'r-owner', expires_in: 3600, user: { id: 'u-owner', email: 'bora@example.org' } };

const hold = (page: Page) => page.evaluate(() => { const w = window as unknown as { __hold?: { stop: () => void; db: IDBDatabase } }; return new Promise<void>((ok) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const db = r.result; const tx = db.transaction('settings', 'readwrite'); const st = tx.objectStore('settings'); let live = true; const spin = () => { if (!live) return; st.get('__hold').onsuccess = spin; }; w.__hold = { db, stop: () => { live = false; } }; spin(); ok(); }; }); });
const release = (page: Page) => page.evaluate(() => { const w = window as unknown as { __hold?: { stop: () => void; db: IDBDatabase } }; w.__hold?.stop(); setTimeout(() => w.__hold?.db.close(), 50); });

test('go-live card: after a refused re-read the switch is off and the list is hidden; while the retry reads, still off and no old list; after it, the list and the switch', async ({ page }) => {
  await page.addInitScript(REFUSE_READ_KEY);
  await page.route('**/mock/auth/v1/otp', (r) => r.fulfill(json({})));
  await page.route('**/mock/auth/v1/verify', (r) => r.fulfill(json(GRANT)));
  await page.route('**/mock/rest/v1/rpc/accept_invitation', (r) => r.fulfill(json({ code: 'P0002', message: 'there is no open invitation' }, 404)));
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
  const card = page.getByTestId('golive');
  await expect(card.getByTestId('golive-controller')).toBeVisible();
  await expect(card.getByTestId('golive-start')).toBeEnabled();                    // everything is ok and read
  // a re-read (the screen's own save bumps the data version) is refused: the card says so, the list goes, the switch goes off
  await refuseReadKey(page, 'controller');
  await page.getByTestId('soon-days').fill('7');
  await page.getByTestId('soon-days').locator('xpath=../following-sibling::button[1]').click();
  await expect(card.getByTestId('error-state')).toBeVisible();
  await expect(card.getByTestId('golive-controller')).toHaveCount(0);
  await expect(card.getByTestId('golive-start')).toBeDisabled();
  // the refusal is lifted, the retry is still reading: the OLD list is not shown and the switch stays off
  await refuseReadKey(page, undefined);
  await hold(page);
  await card.getByRole('button', { name: 'Δοκιμή ξανά' }).click();
  await expect(card.getByTestId('error-state')).toHaveCount(0);
  await page.waitForTimeout(300);
  await expect(card.getByTestId('golive-controller')).toHaveCount(0);
  await expect(card.getByTestId('golive-start')).toBeDisabled();
  await release(page);
  await expect(card.getByTestId('golive-controller')).toBeVisible();
  await expect(card.getByTestId('golive-start')).toBeEnabled();
});
