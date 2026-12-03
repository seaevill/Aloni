import { expect, test, type Page } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { openSettings } from './helpers/tabs';
import { pickWorkerLang } from './helpers/worker-lang';

// hata-125: a record the server REFUSES must be visible on the WORKER's phone too (it used to show only on the owner's shell). The worker is told how many were refused, what, and to tell the owner;
// nothing is deleted or re-sent. A lost «Το αναλαμβάνω» race (reason «taken») already has its own line under the job and must not show a second time.
const F = '33333333-3333-4333-8333-333333333333';
const NOW = '2026-11-20T06:00:00Z';
const GRANT = { access_token: 'a-w', refresh_token: 'r-w', expires_in: 3600, user: { id: 'u-worker', email: 'worker@example.org' } };
const json = (body: unknown, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(body) });

async function mock(page: Page, opts: { openJob?: boolean } = {}) {
  const r = (table: string, row: Record<string, unknown>, seq: number) => ({ table, x: '5', seq, row: { farm_id: F, created_at: NOW, ...row } });
  const rows = [
    r('workers', { id: 'w1', name: 'Δοκιμή', user_id: 'u-worker' }, 1), r('parcels', { id: 'pa1', name: 'Κάτω Κάμπος', area_str: '0.5' }, 2),
    r('products', { id: 'pr1', name: 'Kocide 2000', type: 'fungicide', unit: 'kg' }, 3),
    ...(opts.openJob ? [r('jobs', { id: 'jobFree', kind: 'spray', status: 'planned', product_id: 'pr1', dose_str: '0.025', dose_unit: 'ml/str', planned_for: '2026-11-20' }, 4)] : []),
  ];
  const sent: string[] = [];
  await page.route('**/mock/auth/v1/otp', (x) => x.fulfill(json({})));
  await page.route('**/mock/auth/v1/verify', (x) => x.fulfill(json(GRANT)));
  await page.route('**/mock/rest/v1/rpc/accept_invitation', (x) => x.fulfill(json({ farms: [F] })));
  await page.route('**/mock/rest/v1/farm_members*', (x) => x.fulfill(json([{ active: true }])));   // hata-93: after a 42501 the phone asks whether the membership is still active: it is, so the refusal stands
  await page.route('**/mock/rest/v1/rpc/apply_ops', (x) => {      // hata-90: the server refuses every record of the worker's phone with the row-level-security error (42501)
    const ops = (JSON.parse(x.request().postData() ?? '{}') as { p_ops: Array<{ op_id: string; table: string }> }).p_ops;
    for (const o of ops) sent.push(o.table);
    return x.fulfill(json(ops.map((o) => ({ op_id: o.op_id, status: 'rejected', code: '42501', reason: `new row violates row-level security policy for table "${o.table}"` }))));
  });
  await page.route('**/mock/rest/v1/rpc/claim_job', (x) => x.fulfill(json({ status: 'taken' })));
  await page.route('**/mock/rest/v1/rpc/pull', (x) => x.fulfill(json({ rows, more: false, reset: false, cursor: { x: '9', s: 4, g: 'g1', v: 'w' } })));
  return sent;
}

async function signIn(page: Page) {
  await page.goto('/');
  await openSettings(page);
  await page.getByTestId('sign-in').locator('input').first().fill('worker@example.org');
  await page.getByTestId('signin-send').click();
  await page.getByTestId('sign-in').locator('input').nth(1).fill('123456');
  await page.getByTestId('signin-verify').click();
  await expect(page.getByTestId('worker-app')).toBeVisible();
}

test('hata-125: the server refuses the worker\'s observation: her screen says how many, what, and to tell the owner (el and hi); the record is kept and nothing is re-sent', async ({ page }) => {
  test.setTimeout(90_000);                                                 // the 10 s «undo» window is part of the real flow
  await fixClock(page);
  const sent = await mock(page);
  await signIn(page);
  await expect(page.getByTestId('worker-refused')).toHaveCount(0);       // nothing refused yet: no line, no space
  await page.getByTestId('worker-tab-observe').click();
  await page.getByRole('button', { name: 'Κάτω Κάμπος' }).click();
  await page.getByTestId('kind-pest').click();
  await page.getByTestId('observe-save').click();
  const line = page.getByTestId('worker-refused');
  // the 10 s «undo» window, then the record is queued; a sync round (the «online» event) sends it and the server refuses it
  await expect(async () => { await page.evaluate(() => window.dispatchEvent(new Event('online'))); await expect(line).toBeVisible({ timeout: 1_500 }); }).toPass({ timeout: 45_000 });
  await expect(line).toContainText('1 απορρίφθηκε από τον διακομιστή');
  await expect(line).toContainText('Παρατήρηση');
  await expect(line).toContainText('Ενημερώστε τον ιδιοκτήτη· η εγγραφή δεν χάθηκε.');
  await expect(line).not.toContainText('42501');                          // no server jargon for a worker
  await pickWorkerLang(page, 'हिन्दी');
  await expect(line).toContainText('सर्वर ने 1 रिकॉर्ड स्वीकार नहीं किया।');   // Hindi has the count and the tell-the-owner sentence; the record's name falls back to Greek
  await expect(line).toContainText('मालिक को बताइए; रिकॉर्ड खोया नहीं है।');
  await expect(line).toContainText('Παρατήρηση');                          // the record's name has no Hindi text yet: the documented Greek fallback
  expect(sent.filter((t) => t === 'observations')).toHaveLength(1);       // sent once, never re-sent
  await page.reload();
  await expect(page.getByTestId('worker-refused')).toBeVisible();       // the refusal is on the phone, not in the memory of this screen
  expect(sent.filter((t) => t === 'observations')).toHaveLength(1);
});

test('hata-125: a lost «Το αναλαμβάνω» (reason «taken») keeps its own line under the job and does NOT also show in the refused line', async ({ page }) => {
  await fixClock(page);
  await mock(page, { openJob: true });
  await signIn(page);
  await page.getByTestId('worker-take').click();
  await expect(page.getByTestId('worker-free-job').getByRole('alert')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId('worker-refused')).toHaveCount(0);
});
