import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { closeSheetAndSettle } from './helpers/sheet';
import { loadDemoAndSettle } from './helpers/demo';
import { tapSettled } from './helpers/settle';

// ar-20: tapping an overdue (or today's) job card on Σήμερα opens its detail: why it is late (the worker's reason, or that none was written), how it was to be done (as stored), the stored weather of its day next to today's,
// «if sprayed now, cut from» ONLY from a signed label, and NO verdict on soil or spraying (that is the agronomist's call). The clock is fixed: today is 2026-11-20 in Athens.
test.use({ viewport: { width: 375, height: 812 } });

async function seasonDemo(page: Page): Promise<void> {
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('jobs-overdue')).toBeVisible();
}

interface Overdue { id: string; parcelId: string; plannedFor: string; dose: string }
/** The oldest open spray job planned before today, read from this phone's own store (the Demo farm). */
const oldestOverdue = (page: Page): Promise<Overdue> => page.evaluate(() => new Promise<{ id: string; parcelId: string; plannedFor: string; dose: string }>((ok, bad) => {
  const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
  o.onsuccess = () => {
    const tx = o.result.transaction(['jobs', 'job_plantings', 'plantings'], 'readonly');
    const jobs = tx.objectStore('jobs').getAll(); const links = tx.objectStore('job_plantings').getAll(); const pl = tx.objectStore('plantings').getAll();
    tx.oncomplete = () => {
      const late = (jobs.result as Array<Record<string, string>>).filter((j) => j.status === 'planned' && j.planned_for < '2026-11-20').sort((a, b) => a.planned_for.localeCompare(b.planned_for))[0]!;
      const link = (links.result as Array<Record<string, string>>).find((l) => l.job_id === late.id)!;
      const planting = (pl.result as Array<Record<string, string>>).find((p) => p.id === link.planting_id)!;
      ok({ id: late.id, parcelId: planting.parcel_id, plannedFor: late.planned_for, dose: late.dose_str! });
    };
  };
}));
/** Merge fields into a stored row (or replace a whole row): the test plays what the sync, the weather job or the worker's phone would have written. */
const writeRow = (page: Page, store: string, key: string | undefined, row: Record<string, unknown>): Promise<void> => page.evaluate(([s, k, r]) => new Promise<void>((ok, bad) => {
  const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
  o.onsuccess = () => {
    const tx = o.result.transaction([s as string], 'readwrite'); const st = tx.objectStore(s as string);
    tx.oncomplete = () => ok();
    if (k === undefined) { st.put(r); return; }
    st.get(k as string).onsuccess = (e) => st.put({ ...((e.target as IDBRequest).result as object), ...(r as object) });
  };
}), [store, key, row] as const);

test('an overdue card opens the detail: late days, type, worker, dose as stored, the reason is «not written», a signed label gives the earliest cut', async ({ page }) => {
  await seasonDemo(page);
  const job = await oldestOverdue(page);
  await page.getByTestId('jobs-overdue').getByTestId('job-planned').first().click();
  const sheet = page.getByTestId('sheet-job');
  await expect(sheet).toBeVisible();
  await expect(sheet.getByTestId('job-late-days')).toHaveText('Καθυστερεί 5 ημέρες');
  await expect(sheet).toContainText('Ψεκασμός');
  await expect(sheet.getByTestId('job-why')).toContainText('Δεν γράφτηκε λόγος.');
  const dose = await sheet.getByTestId('job-dose').innerText();
  expect(dose, 'the dose is the stored text, only the decimal separator changes (never rounded)').toContain(job.dose.split('.').join(','));
  await expect(sheet.getByTestId('job-note')).toContainText('δεν γράφτηκε σημείωση');
  await expect(sheet.getByTestId('job-wx')).toBeVisible();
  const cut = await sheet.getByTestId('job-cut').innerText();
  expect(cut, 'a signed Demo label gives a real date').toMatch(/\d/);
  expect(cut).not.toContain('άγνωστο');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test('escape: the same job with an UNSIGNED label shows the earliest cut as unknown, never a date', async ({ page }) => {
  await seasonDemo(page);
  const job = await oldestOverdue(page);
  const labelId = await page.evaluate((id) => new Promise<string>((ok, bad) => {
    const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
    o.onsuccess = () => { const tx = o.result.transaction(['jobs'], 'readonly'); const g = tx.objectStore('jobs').get(id); tx.oncomplete = () => ok((g.result as { label_use_id: string }).label_use_id); };
  }), job.id);
  await writeRow(page, 'label_uses', labelId, { sign_off: null });
  await page.reload();
  await page.getByTestId('jobs-overdue').getByTestId('job-planned').first().click();
  const cut = page.getByTestId('sheet-job').getByTestId('job-cut');
  await expect(cut).toContainText('άγνωστο: δεν υπάρχει υπογεγραμμένη ετικέτα με αναμονή');
  expect(await cut.innerText()).not.toMatch(/\d{1,2}\s\S+\s\d{2}:\d{2}/);
});

test('the weather of the planned day sits next to today; a day that is not stored is «—», never another day', async ({ page }) => {
  await seasonDemo(page);
  const job = await oldestOverdue(page);
  const weather = await page.evaluate((parcel) => new Promise<{ id: string; farm_id: string }>((ok, bad) => {
    const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
    o.onsuccess = () => { const tx = o.result.transaction(['weather'], 'readonly'); const g = tx.objectStore('weather').getAll(); tx.oncomplete = () => ok((g.result as Array<{ id: string; farm_id: string; parcel_id: string }>).find((w) => w.parcel_id === parcel)!); };
  }), job.parcelId);
  // planned day: wind 12, gust 31, rain 0 (stored); today: wind 7, gust 15 and NO rain value; the day between is absent
  await writeRow(page, 'weather', undefined, { ...weather, days: [{ date: job.plannedFor, wind_kmh: 12, gust_kmh: 31, rain_mm: 0 }, { date: '2026-11-20', wind_kmh: 7, gust_kmh: 15 }] });
  await page.reload();
  await page.getByTestId('jobs-overdue').getByTestId('job-planned').first().click();
  const wx = page.getByTestId('sheet-job').getByTestId('job-wx');
  await expect(wx).toContainText('Άνεμος 12 km/h · ριπές 31 km/h · βροχή 0 mm');
  await expect(wx).toContainText('Άνεμος 7 km/h · ριπές 15 km/h · βροχή —');
  // the planned day is removed from the stored weather: it is said, not filled in from today or a neighbour
  await closeSheetAndSettle(page);
  await writeRow(page, 'weather', undefined, { ...weather, days: [{ date: '2026-11-20', wind_kmh: 7, gust_kmh: 15, rain_mm: 0 }, { date: '2026-11-19', wind_kmh: 40, gust_kmh: 60, rain_mm: 9 }] });
  await page.reload();
  await page.getByTestId('jobs-overdue').getByTestId('job-planned').first().click();
  const wx2 = page.getByTestId('sheet-job').getByTestId('job-wx');
  await expect(wx2).toContainText('— δεν έχει αποθηκευτεί καιρός για αυτή την ημέρα');
  expect(await wx2.innerText()).not.toContain('40 km/h');
});

test('escape: even with calm stored weather the sheet gives no verdict («suitable», «not suitable», «safe») and says to ask the agronomist', async ({ page }) => {
  await seasonDemo(page);
  const job = await oldestOverdue(page);
  const weather = await page.evaluate((parcel) => new Promise<{ id: string; farm_id: string }>((ok, bad) => {
    const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
    o.onsuccess = () => { const tx = o.result.transaction(['weather'], 'readonly'); const g = tx.objectStore('weather').getAll(); tx.oncomplete = () => ok((g.result as Array<{ id: string; farm_id: string; parcel_id: string }>).find((w) => w.parcel_id === parcel)!); };
  }), job.parcelId);
  await writeRow(page, 'weather', undefined, { ...weather, days: [{ date: job.plannedFor, wind_kmh: 5, gust_kmh: 8, rain_mm: 0 }, { date: '2026-11-20', wind_kmh: 5, gust_kmh: 8, rain_mm: 0 }] });
  await page.reload();
  await page.getByTestId('jobs-overdue').getByTestId('job-planned').first().click();
  const sheet = page.getByTestId('sheet-job');
  const text = (await sheet.innerText()).toLowerCase();
  for (const word of ['κατάλληλ', 'ακατάλληλ', 'ασφαλ', 'ψεκάστε', 'μπορείτε να ψεκάσετε', 'δεν βλάπτει', 'no harm', 'uygun', 'zarar vermez']) expect(text, word).not.toContain(word);
  await expect(sheet.getByTestId('job-ask')).toContainText('Ρωτήστε τον γεωπόνο σας');
  await expect(sheet.getByTestId('job-ask-spray')).toContainText('δείχνουμε μόνο μετρήσεις');
});

test('«Δεν έγινε»: the worker\'s reason is shown, and the job stays reachable from Εργασίες', async ({ page }) => {
  await seasonDemo(page);
  const job = await oldestOverdue(page);
  await writeRow(page, 'jobs', job.id, { status: 'skipped', skip_reason: 'rain', notes: 'Έβρεχε το πρωί', updated_at: '2026-11-20T08:00:00.000Z' });
  await page.reload();
  await tapSettled(page, 'tasks-counts');
  const group = page.getByTestId('sheet-jobs-skipped');
  await expect(group).toContainText('Δεν έγιναν σήμερα');
  await group.getByTestId('job-row').click();
  const sheet = page.getByTestId('sheet-job');
  await expect(sheet.getByTestId('job-why')).toContainText('Βροχή');
  await expect(sheet.getByTestId('job-note')).toContainText('Έβρεχε το πρωί');
  await expect(sheet.getByTestId('job-cut'), 'a closed job has no «if sprayed now»').toHaveCount(0);
});
