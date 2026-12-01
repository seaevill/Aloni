# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: live-golive.spec.ts >> the button is closed until everything is ok; signing in sends nothing; pressing it sends an empty call, then the records, then pulls; the switch stays on after a reload
- Location: ../../wt-qa/app/tests/e2e/live-golive.spec.ts:53:1

# Error details

```
Error: page.reload: net::ERR_ABORTED; maybe frame was detached?
Call log:
  - waiting for navigation until "load"

```

# Page snapshot

```yaml
- generic [ref=f1e2]:
  - main [ref=f1e3]:
    - status [ref=f1e4]: 1 μη συγχρονισμένο
    - alert [ref=f1e5]:
      - generic [ref=f1e6]: Δεν υπάρχει πρόσφατο αντίγραφο (πάνω από 7 ημέρες ή ποτέ). Κάντε εξαγωγή από τα «Άλλα».
      - button "Αντίγραφο δεδομένων" [ref=f1e7]
    - generic [ref=f1e8]:
      - generic [ref=f1e9]:
        - heading "Χωράφια" [level=1] [ref=f1e10]
        - 'button "Χωράφια 1 Χωρίς αναμονή: 0" [ref=f1e11]':
          - generic [ref=f1e12]:
            - text: Χωράφια
            - strong [ref=f1e13]: "1"
          - generic [ref=f1e14]: "Χωρίς αναμονή: 0"
      - button "Προσθήκη χωραφιού" [active] [ref=f1e15]
      - generic [ref=f1e16]:
        - text: Αναζήτηση
        - searchbox "Αναζήτηση" [ref=f1e17]
      - generic [ref=f1e18]:
        - button "Δεν έχουν οριστεί όρια στον χάρτη ακόμα. Κάτω Κάμπος 0,5 στρ. Χωρίς αναμονή" [ref=f1e19]:
          - generic [ref=f1e20]: Δεν έχουν οριστεί όρια στον χάρτη ακόμα.
          - generic:
            - strong [ref=f1e21]: Κάτω Κάμπος
            - generic [ref=f1e22]: 0,5 στρ.
            - generic [ref=f1e23]: Χωρίς αναμονή
        - generic [ref=f1e29]: "Χωρίς ψεκασμό · Κοπή: δεν υπάρχει καταγεγραμμένη αναμονή"
        - generic [ref=f1e30]: μη συγχρονισμένο
        - button "Αρχειοθέτηση" [ref=f1e32]
  - generic [ref=f1e33]: Το χωράφι αποθηκεύτηκε. Αποθηκεύτηκε στο τηλέφωνο. Θα σταλεί όταν συνδεθεί λογαριασμός.
  - generic [ref=f1e34]:
    - generic [ref=f1e35]:
      - text: Το χωράφι αποθηκεύτηκε.
      - generic [ref=f1e36]: Αποθηκεύτηκε στο τηλέφωνο. Θα σταλεί όταν συνδεθεί λογαριασμός.
    - button "Αναίρεση" [ref=f1e37]
  - navigation "Κύρια πλοήγηση" [ref=f1e38]:
    - button "Σήμερα" [ref=f1e39]
    - button "Φυτά" [ref=f1e44]
    - button "Χωράφια" [ref=f1e49]
    - button "Παραγγελίες" [ref=f1e54]
    - button "Άλλα" [ref=f1e59]
```

# Test source

```ts
  1   | import { expect, test, type Page } from '@playwright/test';
  2   | import { openSettings } from './helpers/tabs';
  3   | 
  4   | // The go-live wizard against the MOCK backend (the e2e build): the button is closed until every item is ok; signing in alone sends NOTHING; pressing it sends an empty call first, then
  5   | // the queued records, then pulls; a server error switches nothing on.
  6   | const GRANT = { access_token: 'a-owner', refresh_token: 'r-owner', expires_in: 3600, user: { id: 'u-owner', email: 'bora@example.org' } };
  7   | const json = (body: unknown, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(body) });
  8   | 
  9   | async function mock(page: Page, applyStatus = 200): Promise<{ applied: Array<Array<{ table: string }>>; pulls: number }> {
  10  |   const seen = { applied: [] as Array<Array<{ table: string }>>, pulls: 0 };
  11  |   await page.route('**/mock/auth/v1/otp', (r) => r.fulfill(json({})));
  12  |   await page.route('**/mock/auth/v1/verify', (r) => r.fulfill(json(GRANT)));
  13  |   await page.route('**/mock/rest/v1/rpc/accept_invitation', (r) => r.fulfill(json({ code: 'P0002', message: 'there is no open invitation' }, 404)));
  14  |   await page.route('**/mock/rest/v1/rpc/apply_ops', (r) => {
  15  |     const ops = (JSON.parse(r.request().postData() ?? '{}') as { p_ops: Array<{ op_id: string; table: string }> }).p_ops;
  16  |     seen.applied.push(ops);
  17  |     return applyStatus === 200 ? r.fulfill(json(ops.map((o) => ({ op_id: o.op_id, status: 'applied' })))) : r.fulfill(json({ message: 'boom' }, applyStatus));
  18  |   });
  19  |   await page.route('**/mock/rest/v1/rpc/pull', (r) => { seen.pulls += 1; return r.fulfill(json({ rows: [], more: false, reset: false, cursor: { x: '1', s: 1, g: 'g1', v: 'owner' } })); });
  20  |   return seen;
  21  | }
  22  | 
  23  | async function prepare(page: Page) {
  24  |   await page.goto('/');
  25  |   await page.locator('nav.tabs [data-tab="parcels"]').click();
  26  |   await page.getByTestId('empty-state').locator('button').click();
  27  |   await page.locator('input.input').nth(0).fill('Κάτω Κάμπος'); await page.locator('input.input').nth(1).fill('0,5');
  28  |   await page.getByTestId('parcel-save').click();
  29  |   // everything the wizard asks for, written straight into the phone's settings (the screens that do it are tested elsewhere)
  30  |   await page.evaluate(() => new Promise<void>((done) => {
  31  |     const r = indexedDB.open('aloni');
  32  |     r.onsuccess = () => {
  33  |       const tx = r.result.transaction('settings', 'readwrite'); const s = tx.objectStore('settings');
  34  |       s.put({ key: 'controller', value: { name: 'Bora', address: 'Megara', phone: '210' } });
  35  |       s.put({ key: 'business', value: { vat_id: '123456789', farm_name: 'Bora farm' } });
  36  |       s.put({ key: 'readiness', value: { migration: '0041', advisor: true } });
  37  |       s.put({ key: 'last_backup_at', value: new Date().toISOString() });
  38  |       tx.oncomplete = () => done();
  39  |     };
  40  |   }));
> 41  |   await page.reload();
      |              ^ Error: page.reload: net::ERR_ABORTED; maybe frame was detached?
  42  | }
  43  | 
  44  | async function signIn(page: Page) {
  45  |   await openSettings(page);
  46  |   await page.getByTestId('sign-in').locator('input').first().fill('bora@example.org');
  47  |   await page.getByTestId('signin-send').click();
  48  |   await page.getByTestId('sign-in').locator('input').nth(1).fill('123456');
  49  |   await page.getByTestId('signin-verify').click();
  50  |   await expect(page.getByTestId('signed-in')).toBeVisible();
  51  | }
  52  | 
  53  | test('the button is closed until everything is ok; signing in sends nothing; pressing it sends an empty call, then the records, then pulls; the switch stays on after a reload', async ({ page }) => {
  54  |   const seen = await mock(page);
  55  |   await page.goto('/');
  56  |   await openSettings(page);
  57  |   await expect(page.getByTestId('golive-start')).toBeDisabled();                 // nothing is ready yet
  58  |   await prepare(page);
  59  |   await openSettings(page);
  60  |   await expect(page.getByTestId('golive-start')).toBeDisabled();                 // not signed in yet
  61  |   await expect(page.getByTestId('golive-signed_in')).toHaveAttribute('data-ok', 'no');
  62  |   await signIn(page);
  63  |   await page.waitForTimeout(500);
  64  |   expect(seen.applied).toHaveLength(0);                                          // signed in, switch off: NOTHING was sent
  65  |   await expect(page.getByTestId('golive-start')).toBeEnabled();
  66  |   await page.getByTestId('golive-start').click();
  67  |   await expect(page.getByTestId('golive-on')).toBeVisible();
  68  |   await expect(page.getByTestId('sync-chip')).toContainText('τελευταίος', { timeout: 15_000 });      // B5: after a round that WORKED the chip shows its clock time (and nothing is claimed before that)
  69  |   expect(seen.applied[0]).toHaveLength(0);                                       // the empty call first
  70  |   expect(seen.applied.flat().map((o) => o.table)).toContain('parcels');          // then the record
  71  |   expect(seen.pulls).toBeGreaterThan(0);
  72  |   await page.reload();
  73  |   await openSettings(page);
  74  |   await expect(page.getByTestId('golive-on')).toBeVisible();                     // the switch is remembered
  75  | });
  76  | 
  77  | test('a server error switches nothing on, says so in plain words, and keeps the data', async ({ page }) => {
  78  |   await mock(page, 500);
  79  |   await prepare(page);
  80  |   await signIn(page);
  81  |   await page.getByTestId('golive-start').click();
  82  |   await expect(page.getByTestId('golive-failed')).toBeVisible();
  83  |   await expect(page.getByTestId('golive-on')).toHaveCount(0);
  84  |   await page.locator('nav.tabs [data-tab="parcels"]').click();
  85  |   await expect(page.locator('main .card').first()).toContainText('Κάτω Κάμπος');   // the data is still on the phone
  86  | });
  87  | 
  88  | // B5: «back up first» is ONE tap in the wizard, not a trip to another screen.
  89  | test('without a fresh backup the wizard offers «Αντίγραφο τώρα»: one tap downloads the backup and opens the button', async ({ page }) => {
  90  |   await mock(page);
  91  |   await prepare(page);
  92  |   await page.evaluate(() => new Promise<void>((done) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const tx = r.result.transaction('settings', 'readwrite'); tx.objectStore('settings').delete('last_backup_at'); tx.oncomplete = () => done(); }; }));
  93  |   await page.goto('/');
  94  |   await signIn(page);
  95  |   await expect(page.getByTestId('golive-backup')).toHaveAttribute('data-ok', 'no');
  96  |   await expect(page.getByTestId('golive-start')).toBeDisabled();
  97  |   const download = page.waitForEvent('download');
  98  |   await page.getByTestId('golive-backup-now').click();
  99  |   expect((await download).suggestedFilename()).toMatch(/^aloni-backup-\d{4}-\d{2}-\d{2}\.json$/);
  100 |   await expect(page.getByTestId('golive-backup')).toHaveAttribute('data-ok', 'yes');
  101 |   await expect(page.getByTestId('golive-start')).toBeEnabled();
  102 |   await expect(page.getByTestId('golive-backup-now')).toHaveCount(0);                         // nothing to offer once the backup is fresh
  103 | });
  104 | 
  105 | // B6: a record the server REFUSES is explained in plain Greek (what, why, what to do), stays on the phone, and «Το είδα» only removes the line.
  106 | test('a refused record is explained, never lost; «Το είδα» removes the line but not the record', async ({ page }) => {
  107 |   await mock(page);
  108 |   await prepare(page);
  109 |   await signIn(page);
  110 |   await page.getByTestId('golive-start').click();
  111 |   await expect(page.getByTestId('golive-on')).toBeVisible();
  112 |   await page.route('**/mock/rest/v1/rpc/apply_ops', (r) => {                                  // from now on the server refuses every record
  113 |     const ops = (JSON.parse(r.request().postData() ?? '{}') as { p_ops: Array<{ op_id: string }> }).p_ops;
  114 |     return r.fulfill(json(ops.map((o) => ({ op_id: o.op_id, status: 'rejected', code: '23514', reason: 'harvest blocked: a spray on this planting has an unknown or running waiting (PHI) or re-entry (REI) period' }))));
  115 |   });
  116 |   await page.locator('nav.tabs [data-tab="parcels"]').click();
  117 |   await page.locator('main button.btn').first().click();
  118 |   await page.locator('input.input').nth(0).fill('Νέο χωράφι'); await page.locator('input.input').nth(1).fill('0,7');
  119 |   await page.getByTestId('parcel-save').click();
  120 |   await page.evaluate(() => window.dispatchEvent(new Event('online')));                       // a sync round now
  121 |   const box = page.getByTestId('sync-rejected');
  122 |   await expect(box).toBeVisible({ timeout: 15_000 });
  123 |   await expect(box.getByTestId('rejected-why')).toContainText('Η συγκομιδή είναι κλειστή');
  124 |   await expect(box.getByTestId('rejected-fix')).toContainText('Περιμένετε');
  125 |   await expect(box).toContainText('παραμένει στο τηλέφωνο');
  126 |   await expect(box.getByTestId('rejected-raw')).toContainText('harvest blocked');             // the server's own words stay visible
  127 |   const parcels = () => page.evaluate(() => new Promise<number>((ok) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const q = r.result.transaction(['parcels']).objectStore('parcels').count(); q.onsuccess = () => { r.result.close(); ok(q.result); }; }; }));
  128 |   expect(await parcels()).toBe(2);                                                            // both parcels are still on the phone
  129 |   await box.getByRole('button', { name: 'Το είδα' }).click();
  130 |   await expect(box).toHaveCount(0);
  131 |   expect(await parcels()).toBe(2);                                                            // dismissing the line deleted no record
  132 | });
  133 | 
```