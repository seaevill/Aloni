import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openOrders, openSettings } from './helpers/tabs';
import { setup } from './helpers/farm';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { tapFirstCutRow } from './helpers/cut-list';

// dl-1 (2/10), docs/i18n/VOICE.md §2 rows 7–12: the Σήμερα sheets and the empty «who» line speak in sentences. They say what was looked for and what the app does NOT know
// («Αν είναι ώριμες, δεν το ξέρουμε»); a missing harvest is «not written», never 0. el, tr and en together.
type L = 'el' | 'tr' | 'en';
const T = {
  el: {
    who: 'Σήμερα δεν έχει γραφτεί ούτε κοπή ούτε ψεκασμός.',
    cropName: 'Σήμερα κόπηκαν', cropNone: 'άγνωστο: σήμερα δεν έχει γραφτεί κοπή',
    cratesNone: 'Σε αυτές τις ημέρες δεν γράφτηκε καμία κοπή, άρα δεν ξέρουμε πόσες κλούβες κόπηκαν. Δεν είναι μηδέν.',
    unknownWhy: "Δεν ξέρουμε πόση αναμονή έχει: λείπει υπογεγραμμένη ετικέτα. Γι' αυτό δεν το μετράμε ανάμεσα στα ελεύθερα.",
  },
  tr: {
    who: 'Bugün henüz ne kesim ne ilaçlama yazıldı.',
    cropName: 'Bugün kesilen kasa', cropNone: 'bilinmiyor: bugün hiç kesim yazılmamış',
    cratesNone: 'Bu günlerde hiç kesim yazılmamış; kaç kasa kesildiğini bilmiyoruz. Bu, sıfır demek değil.',
    unknownWhy: 'Bekleme süresini bilmiyoruz: imzalı etiket eksik. Bu yüzden «bekleme süresi olmayanlar» arasında saymıyoruz.',
  },
  en: {
    who: 'Neither a cut nor a spraying has been written today.',
    cropName: 'Crates cut today', cropNone: 'unknown: nothing cut has been written today',
    cratesNone: 'No cut was written on these days, so we don’t know how many crates were cut. This is not zero.',
    unknownWhy: 'We don’t know how long the wait is: a signed label is missing. That is why we don’t count it among those with no waiting period.',
  },
} as const;
const NOTE = { el: 'Αν είναι ώριμες, δεν το ξέρουμε.', tr: 'Olgun olup olmadığını bilmiyoruz.', en: 'We don’t know if they are ripe.' } as const;
const CLAIM = /hazır|ready|έτοιμ|να κοπούν|must be cut|gerek|lazım/i;      // the app never says ripe / must be cut
const RIPE = /ripe|olgun|ώριμ/i;                                           // «ripe» may appear only inside the «we do not know» sentence

async function seasonDemo(page: Page, lang: L, width = 375): Promise<void> {
  await page.setViewportSize({ width, height: 812 });
  await page.addInitScript((l) => { try { localStorage.setItem('lang', l); } catch { /* ignore */ } }, lang);
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('cut-today')).toBeVisible();
}

/** A real farm with nothing written (set up in Greek, then shown in `lang`): the unknown-with-a-reason texts. */
async function emptyFarm(page: Page, lang: L, width = 375): Promise<void> {
  await page.setViewportSize({ width, height: 812 });
  await iphone(page);
  await setup(page, true);
  await page.evaluate((l) => { try { localStorage.setItem('lang', l); } catch { /* ignore */ } }, lang);
  await page.reload();
  await page.locator('nav.tabs [data-tab="today"]').click();
}

const noOverflow = async (page: Page, testid: string): Promise<void> => {
  const m = await page.evaluate((id) => {
    const el = document.querySelector(`[data-testid="${id}"]`) as HTMLElement;
    return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, esw: el.scrollWidth, ecw: el.clientWidth };
  }, testid);
  expect(m.sw, 'no horizontal scroll on the page').toBeLessThanOrEqual(m.cw);
  expect(m.esw, `${testid} does not overflow sideways`).toBeLessThanOrEqual(m.ecw);
};

for (const lang of ['el', 'tr', 'en'] as const) {
  test(`unknown with a reason (${lang}): the empty «who» line, the crop sheet and the crates sheet say what was not written, and it is never 0`, async ({ page }) => {
    await emptyFarm(page, lang);
    const t = T[lang];
    await expect(page.getByTestId('today-who-none')).toHaveText(t.who);
    await tapFirstCutRow(page);
    const crop = page.getByTestId('sheet-crop');
    await expect(crop.locator('.ds-fact-name').first()).toHaveText(t.cropName);
    await expect(crop.locator('.ds-fact-value').first()).toHaveText(t.cropNone);
    await page.getByTestId('sheet-close').click();
    await openOrders(page, 'store');
    await page.getByTestId('today-cut7-big').click();
    const sheet = page.getByTestId('sheet-crates');
    await expect(sheet.getByTestId('sheet-why')).toHaveText(t.cratesNone);
    expect((await sheet.locator('.ds-bignum-value').innerText()).trim(), 'not written is not 0').not.toMatch(/^0$/);
  });

  test(`Κοπή sheet (${lang}): the unknown group says why it is not counted among the free ones`, async ({ page }) => {
    await seasonDemo(page, lang);
    const t = T[lang];
    await page.getByTestId('num-cut').click();
    const sheet = page.getByTestId('sheet-cut');
    await expect(sheet).toBeVisible();
    await expect(sheet).toContainText(t.unknownWhy);
  });

  test(`escape attempt (${lang}): the sheets never say ready / must be cut, «ripe» only inside «we do not know»; at 320 px nothing overflows`, async ({ page }) => {
    await seasonDemo(page, lang, 320);
    await page.getByTestId('num-cut').click();
    const sheet = page.getByTestId('sheet-cut');
    await expect(sheet).toBeVisible();
    const text = await sheet.innerText();
    expect(text).not.toMatch(CLAIM);
    expect(text.replace(NOTE[lang], '')).not.toMatch(RIPE);
    await noOverflow(page, 'sheet-cut');
    await page.getByTestId('sheet-close').click();
    await openOrders(page, 'store');
    await page.getByTestId('today-cut7-big').click();
    await noOverflow(page, 'sheet-crates');
  });

  test(`escape attempt on the empty farm (${lang}): no «ready», no «ripe» claim; at 320 px nothing overflows`, async ({ page }) => {
    await emptyFarm(page, lang, 320);
    expect(await page.getByTestId('today-who').innerText()).not.toMatch(CLAIM);
    await noOverflow(page, 'today-who');
    await tapFirstCutRow(page);
    const crop = page.getByTestId('sheet-crop');
    const ctext = await crop.innerText();
    expect(ctext).not.toMatch(CLAIM);
    expect(ctext).not.toMatch(RIPE);
    await noOverflow(page, 'sheet-crop');
  });
}

test('the held-count pill keeps a small inset from the card edge, above and below (375 px)', async ({ page }) => {
  await seasonDemo(page, 'el');
  // q-3s: the row and the pill are read in ONE step. Σήμερα is still drawn in stages, and with two `boundingBox()` calls a row that moved between them read as a smaller inset below (CI: 2.9 px; at rest 4.4 above and below).
  const inset = await page.getByTestId('today-held').evaluate((row) => {
    const r = row.getBoundingClientRect(); const p = row.querySelector('.badge')!.getBoundingClientRect();
    return { above: p.top - r.top, below: r.bottom - p.bottom, beside: p.left - r.left };
  });
  expect(inset.above, 'inset above the pill').toBeGreaterThanOrEqual(4);
  expect(inset.below, 'inset below the pill').toBeGreaterThanOrEqual(4);
  expect(inset.beside, 'inset beside the pill').toBeGreaterThanOrEqual(8);
});
