import { expect, test } from '@playwright/test';

test('the Demo register promotes record identity and retains draft and export controls at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 667 });
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-register').click();
  const first = page.getByTestId('register-line').first();
  await expect(first.getByTestId('register-record-product')).toBeVisible();
  await expect(first.getByTestId('register-record-end')).toBeVisible();
  await expect(page.getByTestId('register-draft')).toBeVisible();
  for (const id of ['register-csv', 'register-csv-machine', 'register-csv-warnings', 'register-print']) {
    expect((await page.getByTestId(id).boundingBox())?.height).toBeGreaterThanOrEqual(56);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('the print button opens the browser print action and exposes a Greek draft without signatures', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.addInitScript(() => {
    window.print = () => { document.documentElement.dataset.printRequested = 'yes'; };
  });
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-register').click();
  await page.getByTestId('register-print').click();
  await expect(page.locator('html')).toHaveAttribute('data-print-requested', 'yes');
  await page.emulateMedia({ media: 'print' });
  const draft = page.getByTestId('register-print-page');
  await expect(draft).toBeVisible();
  await expect(draft).toHaveAttribute('lang', 'el');
  await expect(draft).toContainText('ΠΡΟΣΧΕΔΙΟ');
  await expect(draft.getByTestId('register-print-dose').first()).toBeVisible();
  const stored = await page.evaluate(() => new Promise<string[]>((resolve, reject) => {
    const open = indexedDB.open('aloni');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const request = open.result.transaction('job_spray').objectStore('job_spray').getAll();
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        resolve(request.result.map((row: { dose_str: string }) => row.dose_str));
        open.result.close();
      };
    };
  }));
  expect((await draft.getByTestId('register-print-dose').allTextContents()).sort()).toEqual(stored.sort());
  await expect(page.locator('.register .sign')).toBeHidden();
  const evidence = process.env.N23_REGISTER_EVIDENCE;
  if (evidence) await page.screenshot({ path: evidence, animations: 'disabled' });
});

test('the register card keeps the record id in a closed section and the download labels fit one line at 375 px', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-register').click();
  const first = page.getByTestId('register-line').first();
  const id = first.getByTestId('register-id');
  await expect(id).toBeVisible();
  expect(await id.evaluate((el) => (el as HTMLDetailsElement).open)).toBe(false);
  await expect(first.locator('small', { hasText: 'Κωδικός εγγραφής' })).toBeHidden();
  expect((await id.locator('summary').boundingBox())?.height).toBeGreaterThanOrEqual(56);
  await id.locator('summary').click();
  await expect(first.locator('small', { hasText: 'Κωδικός εγγραφής' })).toBeVisible();
  for (const tid of ['register-csv', 'register-json', 'register-csv-machine', 'register-csv-warnings']) {
    const box = await page.getByTestId(tid).boundingBox();
    expect(box?.height).toBeLessThanOrEqual(72);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

const DEMO = '2843e10d-bdc6-5886-a109-84501d373de2';
test('the register counts the records that need completing and lists what each lacks; the Demo farm has no write buttons (375 px)', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.evaluate((farm) => new Promise<void>((ok, bad) => {
    const open = indexedDB.open('aloni');
    open.onerror = () => bad(open.error);
    open.onsuccess = () => {
      const put = (tx: IDBTransaction, store: string, row: object) => tx.objectStore(store).put({ farm_id: farm, ...row });
      const tx = open.result.transaction(['job_spray', 'job_plantings', 'plantings', 'parcels', 'products', 'crops'], 'readwrite');
      put(tx, 'products', { id: 'ar2a-p', name: 'Test product' }); put(tx, 'crops', { id: 'ar2a-c', slug: 'spinach' });
      put(tx, 'parcels', { id: 'ar2a-pa', name: 'Test field' }); put(tx, 'plantings', { id: 'ar2a-pl', parcel_id: 'ar2a-pa', crop_id: 'ar2a-c' });
      put(tx, 'job_plantings', { id: 'ar2a-l', job_id: 'ar2a-j', planting_id: 'ar2a-pl', area_str_treated: '0.25' });
      put(tx, 'job_spray', { id: 'ar2a-s', job_id: 'ar2a-j', product_id: 'ar2a-p', sprayed_at: '2026-11-20T08:00:00Z', dose_str: '0.025', dose_unit: 'ml/str' });
      tx.oncomplete = () => ok();
    };
  }), DEMO);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-register').click();
  await expect(page.getByTestId('register-fillin-count')).toContainText(/^\d+ εγγραφ/);   // the Demo season's own records are counted too
  const codes = await page.getByTestId('register-fillin-rec').filter({ hasText: 'Test product' }).getByTestId('register-fillin-item').evaluateAll((els) => els.map((e) => e.getAttribute('data-code')));
  expect(codes).toEqual(['missing_authorisation_number', 'missing_start_time', 'missing_iacs_parcel_id', 'missing_bbch_stage']);
  await expect(page.getByTestId('register-fill-go')).toHaveCount(0);   // Demo is read-only: no button writes into it
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  const evidence = process.env.AR2A_SHOT;
  if (evidence) await page.screenshot({ path: evidence, animations: 'disabled' });
});
