import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openOrders, openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { openCutList } from './helpers/cut-list';

// dl-1 (1/10), docs/i18n/VOICE.md §2 rows 1–6: Σήμερα speaks in sentences. The Κοπή block says what the app does NOT know («Αν είναι ώριμες, δεν το ξέρουμε»), the held count says what it counts,
// the loads line is a sentence with a subject. el, tr and en together; the 7-day tile (on Παραγγελίες since dv-11) says «cut» and whose records it counts.
type L = 'el' | 'tr' | 'en';
const T = {
  el: { head: 'Για κοπή σήμερα', note: 'Χωρίς αναμονή. Αν είναι ώριμες, δεν το ξέρουμε.', held: /^\d+ φυτεύσεις σε αναμονή ή με άγνωστη αναμονή$/, loads: /^Για (σήμερα|αύριο) παραγγέλθηκαν: [^·]+ [\d,½]+( · [^·]+ [\d,½]+)?( · και \d+ ακόμα)?$/, cut7: 'Κλούβες που κόπηκαν, 7 ημέρες', logged: 'Μετράμε μόνο όσα γράψατε' },
  tr: { head: 'Bekleme süresi olmayanlar', note: 'Bekleme süresi yok. Olgun olup olmadığını bilmiyoruz.', held: /^\d+ ekimde bekleme sürüyor ya da bekleme süresi bilinmiyor$/, loads: /^(Bugün|Yarın) için sipariş: [^·]+ [\d,½]+( · [^·]+ [\d,½]+)?( · \+\d+ ürün daha)?$/, cut7: 'Son 7 günde kesilen kasa', logged: 'Yalnız sizin yazdıklarınız sayılır' },
  en: { head: 'To cut today', note: 'No waiting period. We don’t know if they are ripe.', held: /^\d+ plantings waiting or with an unknown waiting period$/, loads: /^Ordered for (today|tomorrow): [^·]+ [\d,½]+( · [^·]+ [\d,½]+)?( · and \d+ more)?$/, cut7: 'Crates cut, 7 days', logged: 'We count only what you wrote down' },
} as const;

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
  await expect(page.getByTestId('loads-line')).toBeVisible();
}

for (const lang of ['el', 'tr', 'en'] as const) {
  test(`Σήμερα (${lang}): the Κοπή heading, the «we do not know if they are ripe» line under it, the held count and the loads line are sentences`, async ({ page }) => {
    await seasonDemo(page, lang);
    const t = T[lang];
    const head = page.locator('[data-testid="cut-today"] h2');
    await expect(head).toHaveText(t.head);
    const note = page.getByTestId('cut-note');
    await expect(note).toHaveText(t.note);
    // the h2 is for a screen reader only (2 px, at the card's top), so measuring under IT proves nothing: the DRAWN heading is the green tag
    const place = () => page.evaluate(() => {
      const card = document.querySelector('[data-testid=cut-head]')!; const tag = getComputedStyle(card, '::before');
      const tagBottom = card.getBoundingClientRect().top + parseFloat(getComputedStyle(card).borderTopWidth) + parseFloat(tag.top) + parseFloat(tag.height);
      return { under: card.querySelector('[data-testid=cut-note]')!.getBoundingClientRect().top - tagBottom, tag: parseFloat(tag.height) };
    });
    const p = await place();
    expect(p.tag, 'the drawn heading has a size').toBeGreaterThanOrEqual(14);
    expect(p.under, 'the line sits UNDER the drawn heading').toBeGreaterThanOrEqual(4);
    const moved = await page.addStyleTag({ content: `.today .cut-card .cut-note { position:relative; top:-${p.under}px !important; }` });   // rk-1 (4b-7): the note stands under the buttons now, so the push is the measured distance
    expect((await place()).under, 'escape attempt: a line pushed up into the tag is measured as such').toBeLessThan(4);
    await moved.evaluate((e) => (e as Element).remove());
    expect(await page.locator('[data-testid="cut-today"]').getByTestId('cut-note').count(), 'one line, inside the Κοπή block').toBe(1);
    await expect(page.getByTestId('loads-line')).toHaveText(t.loads);
    await expect((await openCutList(page)).getByTestId('today-held').locator('.badge')).toHaveText(t.held);
  });

  test(`Παραγγελίες (${lang}): the 7-day tile says what was cut and whose records are counted`, async ({ page }) => {
    await seasonDemo(page, lang);
    await openOrders(page, 'store');
    const tile = page.getByTestId('today-cut7-big');
    await expect(tile.locator('.ds-bignum-caption')).toHaveText(T[lang].cut7);
    await expect(tile.locator('figcaption')).toHaveText(T[lang].logged);
  });

  test(`escape attempt (${lang}): the Κοπή block never says «ready» or «must be cut»; at 320 px nothing overflows and the loads line stays one line-block of 56–72 px`, async ({ page }) => {
    await seasonDemo(page, lang, 320);
    const text = (await page.getByTestId('cut-today').innerText()).toLowerCase();
    expect(text, 'the app does not know ripeness').not.toMatch(/hazır|ready|έτοιμ|να κοπούν|must|gerek|lazım/);
    const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, line: document.querySelector('[data-testid="loads-line"]')!.getBoundingClientRect().height }));
    expect(m.sw, 'no horizontal scroll at 320 px').toBeLessThanOrEqual(m.cw);
    expect(m.line).toBeGreaterThanOrEqual(56);
    expect(m.line).toBeLessThanOrEqual(72);
    const onToday = (await page.getByTestId('cut-today').getByTestId('today-held').locator('.badge').boundingBox())!;
    expect(onToday.x + onToday.width, 'the held badge on Σήμερα stays inside the screen').toBeLessThanOrEqual(320);
    const badge = (await (await openCutList(page)).getByTestId('today-held').locator('.badge').boundingBox())!;
    expect(badge.x + badge.width, 'the held badge stays inside the screen').toBeLessThanOrEqual(320);
  });
}
