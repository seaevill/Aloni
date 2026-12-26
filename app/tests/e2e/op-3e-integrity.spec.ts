import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openOrders, openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';
import { confirmMigration0037 } from './helpers/readiness';

// op-3e (B5, B6): (B5) in the season Demo, 30 crates of Σπανάκι are cut with NO destination: the board row says «στην αποθήκη: 46 · 30 χωρίς προορισμό» (46 stays 46: the 30 are not added, not 0, not dropped).
// (B6) a server order for 9 crates whose crop row is missing is called «άγνωστο είδος» on the Αποστολή card (never the raw id) and stays in the «not counted» note.
// SHOTS=before|after saves the pictures for the preview PR; the 320 px ones show there is no overflow.
const NOON_30 = '2026-11-20T10:30:00Z';   // 12:30 in Athens: the board is about TOMORROW (2026-11-21)
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const shot = async (name: string, el: ReturnType<Page['locator']>, width: number): Promise<void> => {
  if (process.env.SHOTS) await el.screenshot({ path: `../docs/design/v2/shots/op-3e-${name}-${width}-${process.env.SHOTS}.png` });
};
/** One readwrite transaction on the phone's own database; `work` gets the stores and the rows of `read`. */
const idb = (page: Page, stores: string[], work: string) => page.evaluate(([names, body]) => new Promise<void>((ok, fail) => {
  const r = indexedDB.open('aloni'); r.onerror = () => fail(r.error); r.onblocked = () => fail(new Error('blocked'));
  r.onsuccess = () => {
    const db = r.result; const tx = db.transaction(names as string[], 'readwrite');
    try { new Function('tx', body as string)(tx); } catch (e) { fail(e); }
    tx.oncomplete = () => { db.close(); ok(); }; tx.onerror = () => fail(tx.error);
  };
}), [stores, work] as const);

for (const width of [375, 320]) {
  test(`B5 at ${width} px: the board row says «30 χωρίς προορισμό» next to the store figure; nothing overflows`, async ({ page }) => {
    await page.setViewportSize({ width, height: 812 });
    await page.clock.setFixedTime(new Date(NOON_30));
    const errors = await iphone(page);
    await openSettings(page);
    await loadDemoAndSettle(page, 'demo-season-load');
    await idb(page, ['job_harvest'], `const s = tx.objectStore('job_harvest'); const q = s.getAll(); q.onsuccess = () => { const store = q.result.find((x) => x.destination === 'store'); const bare = { ...store, id: 'op3e-nodest', crates_str: '30' }; delete bare.destination; s.put(bare); };`);
    await page.reload();
    await openOrders(page);
    const row = page.getByTestId('loads-panel').getByTestId('tomorrow-row').filter({ hasText: 'Σπανάκι' });
    await expect(row).toBeVisible();
    await shot('board-row', row, width);
    await expect(row.getByTestId('tomorrow-facts')).toHaveText('Παραγγέλθηκαν 20 · στην αποθήκη: 46 · 30 χωρίς προορισμό · σήμερα κόπηκαν 0');
    expect(await noOverflow(page)).toBe(0);
    expect(errors).toEqual([]);
  });

  test(`B6 at ${width} px: a server order with no crop row is «άγνωστο είδος» on the card (not the raw id) and stays in the not-counted note; nothing overflows`, async ({ page }) => {
    await page.setViewportSize({ width, height: 812 });
    await page.clock.setFixedTime(new Date(NOON_30));
    const errors = await iphone(page);
    await page.getByTestId('empty-state').locator('button').first().click();
    await page.locator('main input.input').nth(0).fill('Κάτω Κάμπος'); await page.locator('main input.input').nth(1).fill('0,5');
    await page.getByTestId('parcel-save').click();
    await expect(page.getByTestId('parcel-save')).toBeHidden();
    await confirmMigration0037(page);
    await idb(page, ['parcels', 'customers', 'customer_orders'], `const q = tx.objectStore('parcels').getAll(); q.onsuccess = () => { const farm = q.result[0].farm_id; tx.objectStore('customers').put({ id: 'op3e-cu', farm_id: farm, name: 'Μαρία Δοκιμή', deleted_at: null }); tx.objectStore('customer_orders').put({ id: 'op3e-o', farm_id: farm, customer_id: 'op3e-cu', crop_id: 'crop-gone-77', crates_str: '9', for_day: '2026-11-21', status: 'open', deleted_at: null }); };`);
    await page.reload();
    await openOrders(page);
    await page.getByTestId('dispatch-tomorrow').click();
    const card = page.getByTestId('dispatch-client').filter({ hasText: 'Μαρία Δοκιμή' });
    await expect(card).toBeVisible();
    await shot('load-card', card, width);
    await expect(card.getByTestId('dispatch-item')).toContainText('άγνωστο είδος: 9');
    await expect(card.getByTestId('dispatch-item')).not.toContainText('crop-gone-77');
    await expect(card.getByTestId('dispatch-item')).toContainText('δεν μετριέται');      // the badge stays: its 9 crates are in the «not counted» count
    await expect(page.getByTestId('tomorrow-unmapped')).toHaveText('1 είδος χωρίς αντιστοίχιση καλλιέργειας δεν εμφανίζεται παραπάνω.');
    expect(await noOverflow(page)).toBe(0);
    expect(errors).toEqual([]);
  });
}
