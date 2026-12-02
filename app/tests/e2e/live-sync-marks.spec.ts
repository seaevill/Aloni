import { expect, test, type Page } from '@playwright/test';
import { settleHistory } from './helpers/sheet';
import { openSettings } from './helpers/tabs';

// E3 sync trust: every record says where it is. A parcel the server confirmed says «στάλθηκε»; a parcel written in airplane mode says «μη συγχρονισμένο» and flips to «στάλθηκε» when the signal comes back;
// one the server refuses says «δεν έγινε δεκτό» and a tap opens the plain explanation (what, why, what to do, and that it is still on the phone). Against the MOCK backend (nothing leaves the machine).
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

test('airplane mode: a record says «on the phone», then «sent» when the signal returns', async ({ page, context }) => {
  await mock(page);
  await goLive(page);
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  await expect(page.getByTestId('mark-sent')).toHaveCount(1);                       // the first parcel reached the server
  await expect(page.getByTestId('mark-sent')).toContainText('στάλθηκε');
  await context.setOffline(true);
  await addParcel(page, 'Νέο χωράφι');
  await expect(page.getByTestId('mark-phone')).toHaveCount(1);                      // written without signal: still only on the phone
  await expect(page.getByTestId('mark-phone')).toContainText('μη συγχρονισμένο');
  await context.setOffline(false);
  await expect(page.getByTestId('mark-sent')).toHaveCount(2, { timeout: 20_000 }); // the signal is back: it was sent
  await expect(page.getByTestId('mark-phone')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  // ev-51: a record the server has is kept in the queue as a stub (no payload), and a reload still says «sent» from that stub alone
  const kept = await page.evaluate(() => new Promise<Array<{ status: string; row: unknown }>>((res) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const q = r.result.transaction('outbox').objectStore('outbox').getAll(); q.onsuccess = () => res(q.result as never); }; }));
  expect(kept.filter((o) => o.status === 'acked').length).toBeGreaterThanOrEqual(2);
  expect(kept.filter((o) => o.status === 'acked' && o.row != null)).toHaveLength(0);
  await page.reload();
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  await expect(page.getByTestId('mark-sent')).toHaveCount(2);
  await expect(page.getByTestId('mark-phone')).toHaveCount(0);
});

test('a refused record says so; a tap explains it in plain Greek and says it is still on the phone', async ({ page }) => {
  await mock(page, /Απορριφθέν/);
  await goLive(page);
  await addParcel(page, 'Απορριφθέν χωράφι');
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  const mark = page.getByTestId('mark-rejected');
  await expect(mark).toHaveCount(1, { timeout: 20_000 });
  expect((await mark.boundingBox())!.height).toBeGreaterThanOrEqual(56);
  await mark.click();
  const sheet = page.getByTestId('sheet-refused');
  await expect(sheet.getByTestId('refused-why')).toContainText('Η συγκομιδή είναι κλειστή');
  await expect(sheet.getByTestId('refused-fix')).toBeVisible();
  await expect(sheet).toContainText('παραμένει στο τηλέφωνο');
  await expect(sheet.getByTestId('refused-raw')).toContainText('harvest blocked');   // the server's own words stay visible
  await page.getByTestId('sheet-close').click();
  await expect(page.getByText('Απορριφθέν χωράφι').first()).toBeVisible();          // nothing was lost
});

// ev-38 (SHOULD 2): after a refusal for conflict the phone shows the server's version, so «it stays on the phone» would be false. The refused sheet shows what the person typed instead (read-only, only the differing fields,
// in the farmer's words: Greek labels, the Greek decimal comma, never a column name). Where there is nothing to show, the old sentence stays for a queued call and an innocent op of a rolled-back group, and is dropped for a real conflict on an uncovered table.
async function seed(page: Page, ops: 'typed' | 'nothing-to-show') {
  await page.evaluate((mode) => new Promise<void>((done) => { const r = indexedDB.open('aloni'); r.onsuccess = () => {
    const tx = r.result.transaction(['parcels', 'outbox'], 'readwrite'); const q = tx.objectStore('parcels').getAll();
    q.onsuccess = () => { const row = q.result[0] as Record<string, unknown>; const base = { farm_id: row.farm_id, device_id: 'd', actor_id: 'a', status: 'rejected', code: '40001', at: '2999-01-01T00:00:00.000Z' };
      if (mode === 'typed') {
        tx.objectStore('outbox').put({ ...base, op_id: 'conflict-op', table: 'parcels', row_id: row.id, op: 'update', row: { ...row, name: 'Δικό μου όνομα', area_str: '0.8', updated_at: '2999-01-01T00:00:00.000Z', deleted_at: '2999-01-01T00:00:00.000Z' }, reason: 'conflict: x', seq: 9999 });
        tx.objectStore('parcels').put({ ...row, name: 'Όνομα από άλλο τηλέφωνο', area_str: '0.5' });
      } else {
        tx.objectStore('outbox').put({ ...base, op_id: 'rpc-op', table: 'rpc:claim_job', row_id: 'j1', op: 'insert', row: { job_id: 'j1' }, reason: 'group rolled back: ' + 'conflict: x', seq: 9998 });
        tx.objectStore('outbox').put({ ...base, op_id: 'innocent-op', table: 'parcels', row_id: row.id, op: 'update', row, reason: 'group rolled back: conflict: x', seq: 9999 });   // its row IS still on the phone, equal to what it sent
        tx.objectStore('outbox').put({ ...base, op_id: 'real-op', table: 'jobs', row_id: 'j-real', op: 'update', row: { id: 'j-real', farm_id: row.farm_id, title: 'mine' }, reason: 'conflict: this record was changed on another phone', seq: 10000 });   // a REAL conflict on a table the list does not cover: the phone holds the server's row
      } };
    tx.oncomplete = () => done(); }; }), ops);
  await page.reload();
}

test('a refusal for conflict does not say the record stays on the phone; it shows what was typed next to what the phone shows now', async ({ page }) => {
  await mock(page);
  await goLive(page);
  await seed(page, 'typed');
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  await page.getByTestId('mark-rejected').click();
  const sheet = page.getByTestId('sheet-refused');
  await expect(sheet.getByTestId('refused-why')).toContainText('άλλαξε σε άλλο τηλέφωνο');
  const typed = sheet.getByTestId('refused-typed');
  await expect(sheet.getByTestId('refused-typed-line')).toHaveCount(2);                // the name and the area; the archive mark and the time are bookkeeping, not listed
  await expect(typed).toContainText('Όνομα χωραφιού: εσείς «Δικό μου όνομα» · τώρα «Όνομα από άλλο τηλέφωνο»');
  await expect(typed).toContainText('Εμβαδόν: εσείς «0,8\u00A0στρ.» · τώρα «0,5\u00A0στρ.»');   // the Greek decimal comma, never «0.8», never a column name
  for (const raw of ['area_str', 'deleted_at', 'updated_at', '2999']) await expect(typed).not.toContainText(raw);
  await expect(sheet).not.toContainText('παραμένει στο τηλέφωνο');
  await typed.scrollIntoViewIfNeeded();
  if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/refused-conflict-375-el.png` });   // a local look at the sheet; CI sets nothing
});

test('nothing to show after a conflict: no crash; the record «stays on the phone» line stays for a queued call and an innocent op of a rolled-back group, and is absent for a real conflict on an uncovered table', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/mock/rest/v1/rpc/farm_weather', (r) => r.fulfill(json([])));   // the weather call is not part of this test: answered, so WebKit raises no cross-origin error of its own
  await mock(page);
  await goLive(page);
  await seed(page, 'nothing-to-show');
  const lines = page.getByTestId('sync-rejected-line');
  await expect(lines).toHaveCount(3);
  await expect(lines.filter({ hasText: 'παραμένει στο τηλέφωνο' })).toHaveCount(2);                // the queued call and the innocent op: their row IS still on the phone
  await expect(lines.filter({ hasNotText: 'παραμένει στο τηλέφωνο' })).toHaveCount(1);             // the real conflict: that would be false, the refusal text says what to do
  await expect(page.getByTestId('rejected-typed')).toHaveCount(0);
  expect(errors).toEqual([]);
});
