import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { openWho } from './helpers/who';
import { TEST_NOW } from '../helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// dl-1 (3/10), VOICE.md §3: «Τι έγινε σήμερα» on Σήμερα, from the Demo season farm's own records, in el and tr. A harvest that says nowhere where it went never gets a guessed place.
type L = 'el' | 'tr';
const NB = ' ';
const DEMO: Record<L, string[]> = {
  el: ['Σήμερα δεν έχει γραφτεί καμία κοπή. Δεν ξέρουμε αν δεν κόπηκε τίποτα ή αν απλώς δεν το γράψατε.', `Η τελευταία κοπή που έχετε γράψει είναι από την Πέμ${NB}19${NB}Νοε.`,
    'Σήμερα έγινε 1 δουλειά: Ψεκασμός στο χωράφι Πευκάκια με «Αζοξυστροβίνη 25% SC» (Θεόδωρος).', 'Καθυστερούν 2 δουλειές.'],
  tr: ['Bugün hiç kesim yazılmadı. Hiçbir şey kesilmediğini mi, yoksa yazılmadığını mı bilmiyoruz.', `Yazdığınız son kesim 19${NB}Kas${NB}Per günü.`,
    'Bugün 1 iş yapıldı: Θεόδωρος Πευκάκια adlı tarlada «Azoksistrobin %25 SC» ile ilaçlama yaptı.', '2 iş gecikmiş.'],
};

async function demo(page: Page, lang: L): Promise<void> {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.addInitScript((l) => { try { localStorage.setItem('lang', l); } catch { /* ignore */ } }, lang);
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('cut-today')).toBeVisible();
}

/** Harvests made at the fixed «now» on the Demo farm's plantings, picked by the Greek crop and field names; `dest` undefined = the row says nothing about where it went. */
async function harvest(page: Page, rows: Array<{ crop: string; parcel: string; crates: string; dest?: string }>): Promise<void> {
  await page.evaluate(({ rows, now }) => new Promise<void>((ok, bad) => {
    const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
    o.onsuccess = () => {
      const tx = o.result.transaction(['plantings', 'crops', 'parcels', 'job_harvest'], 'readwrite');
      const all = (n: string) => new Promise<Array<Record<string, string>>>((r) => { const q = tx.objectStore(n).getAll(); q.onsuccess = () => r(q.result as Array<Record<string, string>>); });
      void Promise.all([all('plantings'), all('crops'), all('parcels')]).then(([pl, cr, pa]) => {
        rows.forEach((r, i) => {
          const p = pl.find((x) => x.crop_id === cr.find((c) => c.name_el === r.crop)!.id && x.parcel_id === pa.find((q) => q.name === r.parcel)!.id)!;
          tx.objectStore('job_harvest').put({ id: `h-wh-${i}`, farm_id: p.farm_id, planting_id: p.id, harvested_at: now, created_at: now, crates_str: r.crates, ...(r.dest ? { destination: r.dest } : {}) });
        });
        tx.oncomplete = () => ok();
      });
    };
  }), { rows, now: TEST_NOW });
  await page.reload();
  await expect(page.getByTestId('what-happened')).toBeVisible();
}
const sentences = async (page: Page): Promise<string[]> => { await expect(page.getByTestId('what-happened')).toBeVisible(); return page.getByTestId('what-happened').locator('p').allInnerTexts(); };

for (const lang of ['el', 'tr'] as const) {
  test(`the Demo season day told in sentences (${lang}): nothing cut, who sprayed, the late jobs; at 320 px nothing overflows`, async ({ page }) => {
    await demo(page, lang);
    expect(await sentences(page)).toEqual(DEMO[lang]);
    await page.setViewportSize({ width: 320, height: 812 });
    const m = await page.evaluate(() => { const b = document.querySelector('[data-testid="what-happened"]') as HTMLElement; return { page: document.documentElement.scrollWidth <= document.documentElement.clientWidth, block: b.scrollWidth <= b.clientWidth }; });
    expect(m).toEqual({ page: true, block: true });
  });
}

// dl-1 (3b): a farmer reads these sentences outdoors, so they are at the body size of the page (16 px), not the 14 px meta size, and the line height leaves room between lines.
test('the sentences are drawn at the body text size, not the small meta size', async ({ page }) => {
  await demo(page, 'el');
  await expect(page.getByTestId('what-happened')).toBeVisible();
  const sz = await page.evaluate(() => {
    const px = (e: Element, k: 'fontSize' | 'lineHeight'): number => parseFloat(getComputedStyle(e)[k]);
    const ps = [...document.querySelectorAll('[data-testid="what-happened"] p')];
    return { body: px(document.body, 'fontSize'), sizes: ps.map((p) => px(p, 'fontSize')), tall: ps.every((p) => px(p, 'lineHeight') >= px(p, 'fontSize') * 1.25) };
  });
  expect(sz.sizes.length).toBeGreaterThan(0);
  for (const s of sz.sizes) expect(s, 'every sentence is as big as the page text').toBe(sz.body);
  expect(sz.body, 'the page text is not the 14 px meta size').toBeGreaterThanOrEqual(16);
  expect(sz.tall, 'line height is at least 1.25 × the font size').toBe(true);
});

test('harvests: the total with crop and field, where the crates went, and the one with no destination is «we do not know where» (el)', async ({ page }) => {
  await demo(page, 'el');
  await harvest(page, [{ crop: 'Σπανάκι', parcel: 'Πευκάκια', crates: '2', dest: 'store' }, { crop: 'Ρόκα', parcel: 'Ράχη', crates: '4', dest: 'direct' }, { crop: 'Ρόκα', parcel: 'Ράχη', crates: '3' }]);
  const s = await sentences(page);
  expect(s.slice(0, 4)).toEqual([
    'Σήμερα κόπηκαν 9 κλούβες: 2 κλούβες Σπανάκι από το χωράφι Πευκάκια και 7 κλούβες Ρόκα από το χωράφι Ράχη.',
    'Στην αποθήκη μπήκαν 2 κλούβες.', 'Απευθείας φορτώθηκαν 4 κλούβες.',
    'Για 1 συγκομιδή (3 κλούβες) δεν γράφτηκε προορισμός, οπότε δεν ξέρουμε πού πήγαν οι κλούβες.',
  ]);
});

const ESCAPE: Record<L, { says: string; never: RegExp }> = {
  el: { says: 'Για 1 συγκομιδή (5 κλούβες) δεν γράφτηκε προορισμός, οπότε δεν ξέρουμε πού πήγαν οι κλούβες.', never: /Στην αποθήκη μπήκ|Απευθείας φορτώθηκ/ },
  tr: { says: '1 hasat kaydında (5 kasa) gideceği yer yazılmamış; nereye gittiğini bilmiyoruz.', never: /Depoya|doğrudan yüklendi/ },
};
for (const lang of ['el', 'tr'] as const) {
  test(`escape attempt (${lang}): a harvest with no destination never lands in the store or the direct loading`, async ({ page }) => {
    await demo(page, lang);
    await harvest(page, [{ crop: 'Ρόκα', parcel: 'Ράχη', crates: '5' }]);
    const text = (await sentences(page)).join(' ');
    expect(text).toContain(ESCAPE[lang].says);
    expect(text).not.toMatch(ESCAPE[lang].never);
  });
}

for (const [lang, head, more] of [['el', 'Τι έγινε σήμερα', 'Αναλυτικά (1)'], ['tr', 'Bugün ne oldu', 'Ayrıntılar (1)']] as const) {
  test(`the heading and the folded records (${lang}): the rows are one tap away, closed by default`, async ({ page }) => {
    await demo(page, lang);
    await expect(page.getByTestId('today-who').getByRole('heading', { name: head })).toHaveCount(1);
    await expect(page.getByTestId('today-who-more').locator('summary')).toHaveText(more);
    await expect(page.getByTestId('today-done-row')).toBeHidden();
    await openWho(page);
    await expect(page.getByTestId('today-done-row')).toBeVisible();
    await expect(page.getByTestId('job-done-today'), 'hata-56: the closed job and its spray record are one event, one row').toHaveCount(0);
  });
}
