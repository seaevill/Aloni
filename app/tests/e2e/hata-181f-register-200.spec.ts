import { expect, test, type Page } from '@playwright/test';
import { loadDemoAndSettle } from './helpers/demo';
import { setup } from './helpers/farm';
import { iphone } from './helpers/iphone';
import { settleDrawn } from './helpers/settle';
import { goTab, openSettings } from './helpers/tabs';

// hata-181f (4): at large text the spraying register broke ingredient names in the middle («amyloliquefacien / s») and in the cause list they crossed the card border.
const WIDTHS = [320, 340, 360, 375, 390, 440];

async function open(page: Page, lang: string, sun: boolean) {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.addInitScript((l) => localStorage.setItem('lang', l), lang);
  await iphone(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');   // the long names are only in the season Demo
  await goTab(page, 'more');
  await page.getByTestId('open-register').click();
  await expect(page.getByTestId('register-line').first()).toBeVisible();
  await page.getByTestId('register-cause-auth').click();
  await expect(page.getByTestId('register-cause-item').first()).toBeVisible();
  await page.getByTestId('register').evaluate((s) => s.querySelectorAll('details').forEach((d) => (d.open = true)));
  await page.addStyleTag({ content: 'html { font-size: var(--zoom, 100%); } html[data-sun] { font-size: calc(var(--zoom, 100%) * 1.125); }' });
  if (sun) await page.evaluate(() => { document.documentElement.dataset.sun = ''; });
  await settleDrawn(page);
}

const setZoom = (page: Page, zoom: string) => page.evaluate((z) => document.documentElement.style.setProperty('--zoom', z), zoom);

/** Words of the register drawn on two lines or past an edge of their box (a word with its own hyphen or slash may wrap there), and names drawn smaller than any text under them. */
const faults = (page: Page) => page.getByTestId('register').evaluate((screen) => {
  const out: string[] = [];
  let words = 0;
  const walker = document.createTreeWalker(screen, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const box = node.parentElement!.closest('.card, button, p, h1');
    if (!box) continue;
    const b = box.getBoundingClientRect();
    for (const m of node.data.matchAll(/\S+/g)) {
      const range = document.createRange();
      range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
      const rects = [...range.getClientRects()].filter((r) => r.width > 0);
      if (rects.length) words++;
      if (new Set(rects.map((r) => Math.round(r.top))).size > 1 && !/[-/]/.test(m[0])) out.push(`split «${m[0]}»`);
      if (rects.some((r) => r.right > b.right + 0.5 || r.left < b.left - 0.5)) out.push(`outside «${m[0]}»`);
    }
  }
  if (words < 100) out.push(`only ${words} words seen`);
  const size = (el: Element) => parseFloat(getComputedStyle(el).fontSize);
  // every visible text of a card, not only one kind of element: nothing is drawn larger than the name it stands under (bekçi #1451: the record-id summary was)
  for (const [group, head] of [['.register-record', 'h2'], ['.register-fill-rec', 'strong']] as const) {
    const groups = screen.querySelectorAll(group);
    if (!groups.length) out.push(`no ${group}`);
    for (const g of groups) {
      const title = g.querySelector(head);
      if (!title) continue;
      for (const el of g.querySelectorAll('*')) {
        const text = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim() !== '');
        if (text && el.getClientRects().length && size(el) > size(title) + 0.1) out.push(`${group}: the name is smaller than a <${el.tagName.toLowerCase()}> under it`);
      }
    }
  }
  if (document.documentElement.scrollWidth > innerWidth) out.push('the page slides sideways');
  return [...new Set(out)];
});

/** Font size of the first element of every kind this fix limits. */
const sizes = (page: Page) => page.getByTestId('register').evaluate((screen) =>
  ['h1', '[data-testid="register-draft"]', '.register-actions .btn', '.register-record h2', '.register-record small', '.register-id summary', '.register-fillin h2', '.register-fill-rec > strong', '.register-fill-rec .register-fill-item > span', '.register-cause .register-fill-item > span']
    .map((s) => parseFloat(getComputedStyle(screen.querySelector(s)!).fontSize)));

for (const lang of ['el', 'tr', 'en']) for (const sun of [false, true]) {
  const name = `${lang}${sun ? ', Daylight mode' : ''}`;

  test(`${name}: the register keeps names whole and inside their cards at large text`, async ({ page }) => {
    test.slow();
    await open(page, lang, sun);
    for (const zoom of ['125%', '150%', '200%']) {
      await setZoom(page, zoom);
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 667 });
        expect.soft(await faults(page), `${zoom}, ${width} px`).toEqual([]);
      }
    }
  });

  // no limit is reached at normal size: every limited text still grows in step with the root size
  test(`${name}: at normal text size the register text is not limited`, async ({ page }) => {
    await open(page, lang, sun);
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 667 });
      await setZoom(page, '100%');
      const normal = await sizes(page);
      await setZoom(page, '112.5%');
      for (const [i, size] of (await sizes(page)).entries()) expect(size, `${width} px, kind ${i}`).toBeCloseTo(normal[i]! * 1.125, 1);
    }
  });
}

// The «Διόρθωση» buttons and the typing box exist only on a real farm (the Demo register is read only). On main a button is 17/16 of the name above it; large text must not widen that gap.
test('a real farm: the correction buttons and the typing box are not drawn larger against the name than at normal size', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await page.evaluate(() => new Promise<void>((ok, bad) => {
    const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
    o.onsuccess = () => {
      const tx = o.result.transaction(['plantings', 'products', 'job_spray', 'job_plantings'], 'readwrite');
      const pl = tx.objectStore('plantings').getAll();
      tx.oncomplete = () => ok();
      pl.onsuccess = () => {
        const p = (pl.result as Array<{ id: string; farm_id: string }>)[0]!;
        tx.objectStore('products').put({ id: 'f4-p', farm_id: p.farm_id, name: 'bacillus amyloliquefaciens', type: 'fungicide', unit: 'kg' });
        tx.objectStore('job_plantings').put({ id: 'f4-l', farm_id: p.farm_id, job_id: 'f4-j', planting_id: p.id, area_str_treated: '0.25' });
        tx.objectStore('job_spray').put({ id: 'f4-s', farm_id: p.farm_id, job_id: 'f4-j', product_id: 'f4-p', sprayed_at: '2026-11-20T08:00:00Z', dose_str: '0.025', dose_unit: 'ml/str' });
      };
    };
  }));
  await page.reload();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-register').click();
  await page.getByTestId('register-cause-auth').click();
  await page.getByTestId('register-cause-go').click();
  await expect(page.getByTestId('register-cause-reg')).toBeVisible();
  await page.locator('[data-testid="register-fillin-item"][data-code="missing_authorisation_number"]').getByTestId('register-fill-go').click();
  await expect(page.getByTestId('register-fill-reg')).toBeVisible();
  await page.addStyleTag({ content: 'html { font-size: var(--zoom, 100%); } html[data-sun] { font-size: calc(var(--zoom, 100%) * 1.125); }' });
  for (const sun of [false, true]) {
    await page.evaluate((on) => { document.documentElement.toggleAttribute('data-sun', on); }, sun);
    for (const zoom of ['100%', '150%', '200%']) {
      await setZoom(page, zoom);
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 667 });
        const bad = await page.getByTestId('register').evaluate((screen) => {
          const size = (el: Element) => parseFloat(getComputedStyle(el).fontSize);
          const out: string[] = [];
          let seen = 0;
          for (const item of screen.querySelectorAll('.register-fill-item')) {
            const name = item.closest('.register-fill-rec')?.querySelector('strong') ?? item.querySelector(':scope > span')!;
            for (const el of item.querySelectorAll('.btn, .input')) {
              seen++;
              if (size(el) > size(name) * 17 / 16 + 0.1) out.push(`<${el.tagName.toLowerCase()}> «${el.textContent}» ${size(el)} under a name of ${size(name)}`);
              if (el.scrollWidth > el.clientWidth + 1 && el.tagName === 'BUTTON') out.push(`«${el.textContent}» wider than its button`);
            }
          }
          if (seen < 4) out.push(`only ${seen} controls seen`);
          return out;
        });
        expect.soft(bad, `${sun ? 'Daylight, ' : ''}${zoom}, ${width} px`).toEqual([]);
      }
    }
  }
});
