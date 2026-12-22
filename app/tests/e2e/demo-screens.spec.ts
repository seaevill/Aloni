import { expect, test, type Page } from '@playwright/test';
import { goTab, openOrders } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { openHistory, closeHistory } from './helpers/farm';
import { settleHistory } from './helpers/sheet';
import { closeCutList, openCutList } from './helpers/cut-list';

const tab = (page: Page, id: string) => goTab(page, id);

test('the demo farm fills every screen, read-only, in Greek at 375 px without overflow, and no write button appears', async ({ page }) => {
  const errors = await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click(); // the second choice on a first start: load the demo
  await expect(page.getByTestId('demo-banner')).toBeVisible();      // hata-115: the Demo load has finished (a farm switch closes an open sheet and rebuilds the screen)
  const noSideways = async (at: string) => expect(await page.evaluate(() => document.documentElement.scrollWidth), at).toBeLessThanOrEqual(375);

  await expect(page.getByTestId('today-counts')).toBeVisible();
  await expect(page.getByTestId('today-cut7-big')).toHaveCount(0); await expect(page.getByTestId('today-kpis')).toHaveCount(0);      // dv-11: the 7-day number lives on Παραγγελίες
  await openOrders(page, 'store'); await expect(page.getByTestId('today-cut7-big')).toBeVisible(); await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('weather-strip')).toBeVisible();   // the strip is there; its values depend on the date, so they are checked in the unit test
  await expect(page.getByTestId('demo-banner')).toHaveText('Επίδειξη – φανταστικά στοιχεία');
  await openHistory(page);
  await expect(page.getByTestId('spray').first()).toBeVisible();
  await openHistory(page);
  expect(await page.getByTestId('spray').count()).toBeGreaterThan(3);
  await expect(page.getByTestId('spray-phi-unknown').first()).toBeVisible(); // some sprays have an unknown waiting period
  await expect(page.getByTestId('spray-phi').first()).toBeVisible(); // some have a known one
  await openHistory(page);
  await expect(page.getByTestId('harvest').first()).toBeVisible();
  await openHistory(page);
  expect(await page.getByTestId('harvest').count()).toBeGreaterThan(3);
  await closeHistory(page);
  const list = await openCutList(page);
  await expect(list.getByTestId('cut').first()).toBeVisible();
  const states = await list.getByTestId('cut').evaluateAll((els) => els.map((e) => e.getAttribute('data-state')));
  expect(states.every((x) => ['free', 'from', 'unknown'].includes(String(x)))).toBe(true);
  expect(states).toContain('unknown'); // unsigned demo labels leave some fields blocked
  await closeCutList(page);
  await expect(page.getByTestId('spray-open')).toBeVisible(); // T14: the demo can be practised in (rows carry the demo farm id, never reach the outbox)
  await expect(page.getByTestId('wait-open')).toHaveCount(0);
  await noSideways('today');

  await tab(page, 'stock');
  await expect(page.getByTestId('product').first()).toBeVisible();
  expect(await page.getByTestId('product').count()).toBeGreaterThan(10);
  await page.getByTestId('product').filter({ hasText: 'χαλκού' }).getByTestId('labeluse-open').click(); // copper: five label uses, all three states
  await expect(page.getByTestId('labeluse-add')).toHaveCount(0);
  await expect(page.getByTestId('labeluse-status').first()).toBeVisible();
  const statuses = await page.getByTestId('labeluse-status').allTextContents();
  expect(statuses.some((s) => s.includes('Υπογραφή γεωπόνου:'))).toBe(true);
  expect(statuses.some((s) => s.includes('Χωρίς υπογραφή γεωπόνου'))).toBe(true);
  expect(statuses.some((s) => s.includes('ΑΠΟΚΛΕΙΣΜΕΝΟ'))).toBe(true);
  await noSideways('label uses');
  await page.getByRole('button', { name: 'Επιστροφή' }).click();
  await page.getByTestId('product').filter({ hasText: 'χαλκού' }).getByTestId('stock-open').click();
  await expect(page.getByTestId('lot').first()).toBeVisible();
  await expect(page.getByTestId('receive-open')).toHaveCount(0);
  await noSideways('lots');
  await tab(page, 'parcels');
  await page.getByTestId('parcel-open').first().click();
  await page.getByTestId('analysis-open').first().click();
  await expect(page.getByTestId('analysis').first()).toContainText('pH');
  await expect(page.getByTestId('analysis-add-soil')).toHaveCount(0);
  await noSideways('analyses');
  await tab(page, 'more');
  await page.getByTestId('open-workers').click();
  await expect(page.getByTestId('worker')).toHaveCount(3);
  await noSideways('workers');
  await expect(page.getByTestId('demo-banner')).toBeVisible(); // on every screen while the demo is active
  await page.getByRole('button', { name: 'Επιστροφή' }).click();
  await page.getByTestId('open-register').click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  expect(errors).toEqual([]);
});

// The weather's age is measured against the page clock (provenance(…, Date.now())): the claim is checked at a fixed noon and at both sides of the Athens midnight, in winter (UTC+2) and in summer (UTC+3),
// where the UTC date and the Athens date differ (hata-60). Every clock is fixed before the page loads, so the run does not depend on the hour it is made at.
const CLOCKS: ReadonlyArray<readonly [string, string]> = [
  ['noon', '2026-11-20T10:30:00Z'], ['winter, 1 s before the Athens midnight', '2026-11-20T21:59:59Z'], ['winter, the Athens midnight', '2026-11-20T22:00:00Z'],
  ['summer, 1 s before the Athens midnight', '2026-07-15T20:59:59Z'], ['summer, the Athens midnight', '2026-07-15T21:00:00Z'],
];
for (const [name, instant] of CLOCKS) {
  test(`the weather names its source and licence and the time of the data; after 12 hours it says «παλιά δεδομένα» (${name})`, async ({ page }) => {
    await fixClock(page, instant);
    await iphone(page);
    await tab(page, 'parcels');                                                      // the REAL farm: one parcel, then stored weather for it
    await page.getByTestId('empty-state').locator('button').click();
    await page.locator('input.input').nth(0).fill('Κάτω Κάμπος'); await page.locator('input.input').nth(1).fill('0,5');
    await page.getByTestId('parcel-save').click();
    await settleHistory(page);                                                       // the closing form's history entry is removed by a navigation: a reload before it lands is aborted
    const stamp = async (secondsAgo: number) => {
      await page.evaluate((s) => new Promise<void>((done) => {
        const r = indexedDB.open('aloni');
        r.onsuccess = () => {
          const tx = r.result.transaction(['parcels', 'weather'], 'readwrite');
          tx.objectStore('parcels').getAll().onsuccess = (e) => {
            const p = (e.target as IDBRequest<Array<{ id: string; farm_id: string }>>).result[0]!;
            const days = [0, 1, 2].map((i) => ({ date: new Date(Date.now() + i * 86_400_000).toLocaleDateString('sv-SE', { timeZone: 'Europe/Athens' }), tmin: 3, tmax: 11, rain_mm: 0, model: 'metno', issued_at: new Date(Date.now() - s * 1000).toISOString() }));
            tx.objectStore('weather').put({ id: p.id, farm_id: p.farm_id, parcel_id: p.id, days });
          };
          tx.oncomplete = () => done();
        };
      }), secondsAgo);
      await page.reload(); await tab(page, 'today');
    };
    await stamp(3 * 3600);
    await expect(page.getByTestId('wx-source')).toContainText('Δεδομένα: MET Norway (CC BY 4.0)');
    await expect(page.getByTestId('wx-stale')).toHaveCount(0);
    await stamp(12 * 3600);                                                          // exactly 12 hours old is still current: it is stale only AFTER 12 hours
    await expect(page.getByTestId('wx-stale')).toHaveCount(0);
    await stamp(12 * 3600 + 1);
    await expect(page.getByTestId('wx-stale')).toHaveText('παλιά δεδομένα');
    await stamp(13 * 3600);
    await expect(page.getByTestId('wx-stale')).toHaveText('παλιά δεδομένα');
  });
}
